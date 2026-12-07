-- ============================================================
-- VÂNIA MODAS · Banco de dados Supabase (tabelas, RLS e funções)
-- Cole tudo no SQL Editor do Supabase e clique em Run.
-- Pode ser executado de novo sem erro (usa "if not exists" / "or replace").
-- ============================================================
create extension if not exists pgcrypto;

-- Administradores ------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admins enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- Tabelas ---------------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  position int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  description text not null default '',
  price numeric(10,2) not null check (price >= 0),
  promo_price numeric(10,2) check (promo_price is null or promo_price >= 0),
  category_id uuid references public.categories(id) on delete set null,
  is_new boolean not null default false,
  is_featured boolean not null default false,
  active boolean not null default true,
  sales_count int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_images (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  url text not null,
  path text not null,
  position int not null default 0,
  is_main boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  size text not null,
  color text not null,
  color_hex text not null default '#cccccc',
  stock int not null default 0 check (stock >= 0),
  created_at timestamptz not null default now(),
  unique (product_id, size, color)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  number bigint generated always as identity,
  customer_name text not null,
  phone text not null,
  city text not null,
  delivery text not null,
  notes text,
  total numeric(10,2) not null default 0,
  status text not null default 'novo' check (status in ('novo','confirmado','entregue','cancelado')),
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name text not null,
  size text not null,
  color text not null,
  quantity int not null check (quantity > 0),
  unit_price numeric(10,2) not null
);

create table if not exists public.store_settings (
  id int primary key default 1 check (id = 1),
  store_name text not null default 'Vânia Modas',
  whatsapp text not null default '',
  instagram text not null default '',
  address text not null default '',
  hours text not null default '',
  delivery_info text not null default '',
  promo_title text not null default '',
  promo_text text not null default ''
);

-- Índices ---------------------------------------------------------
create index if not exists idx_products_category on public.products(category_id);
create index if not exists idx_products_active_created on public.products(active, created_at desc);
create index if not exists idx_images_product on public.product_images(product_id);
create index if not exists idx_variants_product on public.product_variants(product_id);
create index if not exists idx_orders_created on public.orders(created_at desc);
create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_items_order on public.order_items(order_id);

-- updated_at automático -----------------------------------------------
create or replace function public.set_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;
drop trigger if exists trg_products_updated on public.products;
create trigger trg_products_updated before update on public.products
for each row execute function public.set_updated_at();

-- Estoque e mais vendidos: ao CONFIRMAR um pedido, baixa o estoque;
-- ao CANCELAR um pedido já confirmado, devolve o estoque. -------------------
create or replace function public.orders_status_stock() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = old.status then return new; end if;
  if new.status in ('confirmado','entregue') and old.status in ('novo','cancelado') then
    update public.product_variants v set stock = greatest(v.stock - s.q, 0)
      from (select variant_id, sum(quantity)::int q from public.order_items
            where order_id = new.id and variant_id is not null group by variant_id) s
      where v.id = s.variant_id;
    update public.products p set sales_count = p.sales_count + s.q
      from (select product_id, sum(quantity)::int q from public.order_items
            where order_id = new.id and product_id is not null group by product_id) s
      where p.id = s.product_id;
  elsif new.status = 'cancelado' and old.status in ('confirmado','entregue') then
    update public.product_variants v set stock = v.stock + s.q
      from (select variant_id, sum(quantity)::int q from public.order_items
            where order_id = new.id and variant_id is not null group by variant_id) s
      where v.id = s.variant_id;
    update public.products p set sales_count = greatest(p.sales_count - s.q, 0)
      from (select product_id, sum(quantity)::int q from public.order_items
            where order_id = new.id and product_id is not null group by product_id) s
      where p.id = s.product_id;
  end if;
  return new;
end $$;
drop trigger if exists trg_orders_status on public.orders;
create trigger trg_orders_status after update of status on public.orders
for each row execute function public.orders_status_stock();

-- Criação de pedido pela loja (preços e estoque validados no servidor) ------------
create or replace function public.create_order(p_customer jsonb, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders;
  v_item jsonb;
  v_var record;
  v_qty int;
  v_total numeric(10,2) := 0;
  v_lines jsonb := '[]'::jsonb;
  v_name text := btrim(coalesce(p_customer->>'name',''));
  v_phone text := btrim(coalesce(p_customer->>'phone',''));
  v_city text := btrim(coalesce(p_customer->>'city',''));
  v_delivery text := btrim(coalesce(p_customer->>'delivery',''));
  v_notes text := nullif(btrim(coalesce(p_customer->>'notes','')), '');
begin
  if length(v_name) < 2 or length(v_name) > 120 then raise exception 'Informe seu nome.'; end if;
  if length(v_phone) < 8 or length(v_phone) > 30 then raise exception 'Informe um telefone válido.'; end if;
  if length(v_city) < 2 or length(v_city) > 120 then raise exception 'Informe sua cidade.'; end if;
  if v_delivery not in ('Retirada na loja','Entrega') then raise exception 'Escolha a forma de entrega.'; end if;
  if v_notes is not null and length(v_notes) > 500 then raise exception 'Observações muito longas.'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 50 then
    raise exception 'Sua sacola está vazia.';
  end if;

  insert into public.orders (customer_name, phone, city, delivery, notes, total)
  values (v_name, v_phone, v_city, v_delivery, v_notes, 0) returning * into v_order;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::int;
    if v_qty is null or v_qty < 1 or v_qty > 20 then raise exception 'Quantidade inválida.'; end if;
    select v.id as vid, v.size as vsize, v.color as vcolor, v.stock as vstock,
           p.id as pid, p.name as pname, p.active as pactive,
           coalesce(p.promo_price, p.price) as pprice
      into v_var
      from public.product_variants v join public.products p on p.id = v.product_id
      where v.id = (v_item->>'variant_id')::uuid;
    if not found or not v_var.pactive then raise exception 'Um dos produtos não está mais disponível.'; end if;
    if v_var.vstock < v_qty then
      raise exception 'Estoque insuficiente: % (% / %).', v_var.pname, v_var.vsize, v_var.vcolor;
    end if;
    insert into public.order_items (order_id, product_id, variant_id, product_name, size, color, quantity, unit_price)
    values (v_order.id, v_var.pid, v_var.vid, v_var.pname, v_var.vsize, v_var.vcolor, v_qty, v_var.pprice);
    v_total := v_total + v_var.pprice * v_qty;
    v_lines := v_lines || jsonb_build_object('name', v_var.pname, 'size', v_var.vsize, 'color', v_var.vcolor,
                                             'quantity', v_qty, 'unit_price', v_var.pprice);
  end loop;

  update public.orders set total = v_total where id = v_order.id;
  return jsonb_build_object('id', v_order.id, 'number', v_order.number, 'total', v_total, 'items', v_lines);
end $$;
grant execute on function public.create_order(jsonb, jsonb) to anon, authenticated;

-- RLS (segurança) -----------------------------------------------------------
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_images enable row level security;
alter table public.product_variants enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.store_settings enable row level security;

drop policy if exists "publico ve categorias ativas" on public.categories;
create policy "publico ve categorias ativas" on public.categories for select using (active);
drop policy if exists "admin gerencia categorias" on public.categories;
create policy "admin gerencia categorias" on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "publico ve produtos ativos" on public.products;
create policy "publico ve produtos ativos" on public.products for select using (active);
drop policy if exists "admin gerencia produtos" on public.products;
create policy "admin gerencia produtos" on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "publico ve fotos de produtos ativos" on public.product_images;
create policy "publico ve fotos de produtos ativos" on public.product_images for select
  using (exists (select 1 from public.products p where p.id = product_id and p.active));
drop policy if exists "admin gerencia fotos" on public.product_images;
create policy "admin gerencia fotos" on public.product_images for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "publico ve variacoes de produtos ativos" on public.product_variants;
create policy "publico ve variacoes de produtos ativos" on public.product_variants for select
  using (exists (select 1 from public.products p where p.id = product_id and p.active));
drop policy if exists "admin gerencia variacoes" on public.product_variants;
create policy "admin gerencia variacoes" on public.product_variants for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Pedidos: ninguém lê ou altera, exceto administradores (clientes criam via create_order)
drop policy if exists "admin gerencia pedidos" on public.orders;
create policy "admin gerencia pedidos" on public.orders for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists "admin gerencia itens de pedidos" on public.order_items;
create policy "admin gerencia itens de pedidos" on public.order_items for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "publico ve configuracoes" on public.store_settings;
create policy "publico ve configuracoes" on public.store_settings for select using (true);
drop policy if exists "admin altera configuracoes" on public.store_settings;
create policy "admin altera configuracoes" on public.store_settings for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Armazenamento de fotos -------------------------------------------------------
insert into storage.buckets (id, name, public) values ('product-images', 'product-images', true)
on conflict (id) do nothing;
drop policy if exists "fotos publicas" on storage.objects;
create policy "fotos publicas" on storage.objects for select using (bucket_id = 'product-images');
drop policy if exists "admin envia fotos" on storage.objects;
create policy "admin envia fotos" on storage.objects for insert to authenticated with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "admin altera fotos" on storage.objects;
create policy "admin altera fotos" on storage.objects for update to authenticated using (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "admin apaga fotos" on storage.objects;
create policy "admin apaga fotos" on storage.objects for delete to authenticated using (bucket_id = 'product-images' and public.is_admin());

-- Dados iniciais (categorias e configurações da loja) -------------------------------
insert into public.categories (name, slug, position) values
  ('Vestidos','vestidos',1), ('Conjuntos','conjuntos',2), ('Moda casual','moda-casual',3), ('Moda festa','moda-festa',4)
on conflict (slug) do nothing;
insert into public.store_settings (id, store_name, whatsapp, instagram, promo_title, promo_text) values
  (1, 'Vânia Modas', '5577999911439', 'vaniamodasss', 'Peças selecionadas com condições especiais', 'Fale com a gente pelo WhatsApp e confira as ofertas da semana.')
on conflict (id) do nothing;

-- ATUALIZAÇÃO 2 · foto da peça no pedido + foto do topo do site
-- Cole tudo no SQL Editor do Supabase e toque em Run (pode rodar mais de uma vez).

alter table public.order_items add column if not exists image_url text;
alter table public.order_items add column if not exists product_slug text;
alter table public.store_settings add column if not exists hero_image_url text not null default '';
alter table public.store_settings add column if not exists hero_image_path text not null default '';

create or replace function public.create_order(p_customer jsonb, p_items jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_order public.orders;
  v_item jsonb;
  v_var record;
  v_qty int;
  v_total numeric(10,2) := 0;
  v_lines jsonb := '[]'::jsonb;
  v_name text := btrim(coalesce(p_customer->>'name',''));
  v_phone text := btrim(coalesce(p_customer->>'phone',''));
  v_city text := btrim(coalesce(p_customer->>'city',''));
  v_delivery text := btrim(coalesce(p_customer->>'delivery',''));
  v_notes text := nullif(btrim(coalesce(p_customer->>'notes','')), '');
begin
  if length(v_name) < 2 or length(v_name) > 120 then raise exception 'Informe seu nome.'; end if;
  if length(v_phone) < 8 or length(v_phone) > 30 then raise exception 'Informe um telefone válido.'; end if;
  if length(v_city) < 2 or length(v_city) > 120 then raise exception 'Informe sua cidade.'; end if;
  if v_delivery not in ('Retirada na loja','Entrega') then raise exception 'Escolha a forma de entrega.'; end if;
  if v_notes is not null and length(v_notes) > 500 then raise exception 'Observações muito longas.'; end if;
  if jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 50 then
    raise exception 'Sua sacola está vazia.';
  end if;

  insert into public.orders (customer_name, phone, city, delivery, notes, total)
  values (v_name, v_phone, v_city, v_delivery, v_notes, 0) returning * into v_order;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := (v_item->>'quantity')::int;
    if v_qty is null or v_qty < 1 or v_qty > 20 then raise exception 'Quantidade inválida.'; end if;
    select v.id as vid, v.size as vsize, v.color as vcolor, v.stock as vstock,
           p.id as pid, p.name as pname, p.slug as pslug, p.active as pactive,
           coalesce(p.promo_price, p.price) as pprice,
           (select pi.url from public.product_images pi where pi.product_id = p.id
             order by pi.is_main desc, pi.position asc limit 1) as pimg
      into v_var
      from public.product_variants v join public.products p on p.id = v.product_id
      where v.id = (v_item->>'variant_id')::uuid;
    if not found or not v_var.pactive then raise exception 'Um dos produtos não está mais disponível.'; end if;
    if v_var.vstock < v_qty then
      raise exception 'Estoque insuficiente: % (% / %).', v_var.pname, v_var.vsize, v_var.vcolor;
    end if;
    insert into public.order_items (order_id, product_id, variant_id, product_name, size, color, quantity, unit_price, image_url, product_slug)
    values (v_order.id, v_var.pid, v_var.vid, v_var.pname, v_var.vsize, v_var.vcolor, v_qty, v_var.pprice, v_var.pimg, v_var.pslug);
    v_total := v_total + v_var.pprice * v_qty;
    v_lines := v_lines || jsonb_build_object('name', v_var.pname, 'size', v_var.vsize, 'color', v_var.vcolor,
                                             'quantity', v_qty, 'unit_price', v_var.pprice,
                                             'slug', v_var.pslug, 'image_url', v_var.pimg);
  end loop;

  update public.orders set total = v_total where id = v_order.id;
  return jsonb_build_object('id', v_order.id, 'number', v_order.number, 'total', v_total, 'items', v_lines);
end $$;
grant execute on function public.create_order(jsonb, jsonb) to anon, authenticated;
