# Vânia Modas · Loja virtual com painel administrativo

Next.js 14 (App Router) + Supabase (banco, login e fotos) + Vercel.
Os pedidos continuam sendo finalizados pelo WhatsApp: a cliente monta a sacola, o pedido é registrado no banco (preços e estoque validados no servidor) e abre a conversa no WhatsApp da loja com a mensagem pronta.

## O que existe
**Loja:** início com banner, categorias, novidades, mais vendidos, peças selecionadas e promoção · catálogo com busca, filtros (categoria, tamanho, cor, preço, estoque) e ordenação · favoritos · página de cada produto (galeria, zoom, tamanho e cor obrigatórios, quantidade, estoque por variação, relacionados, SEO) · sacola · pedido por WhatsApp · sitemap e robots.

**Painel `/admin`:** login por e-mail e senha · painel com totais · produtos (cadastrar, editar, excluir, indisponível, destaque, novidade, promoção, fotos pelo celular, tamanhos/cores/estoque) · pedidos com status e histórico · mais vendidos · categorias · configurações da loja (WhatsApp, Instagram, endereço, horários, entrega, banner).

**Segurança:** RLS em todas as tabelas; visitantes só leem produtos ativos; apenas usuários da tabela `admins` alteram dados; pedidos só entram pela função `create_order`; fotos só são enviadas por administradores. Nenhuma chave secreta é usada (apenas a chave pública *anon*). Nunca coloque a chave `service_role` neste projeto.

## Variáveis de ambiente
| Nome | Onde encontrar |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → Project Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase → Project Settings → API → chave **anon / public** |
| `NEXT_PUBLIC_SITE_URL` | Endereço do site na Vercel (ex.: https://vania-modas.vercel.app) |

## Passo a passo completo pelo iPhone

### Parte 1 · Supabase (banco e login)
1. Abra supabase.com → **Start your project** → entre com GitHub ou e-mail.
2. **New project**: nome `vania-modas`, crie e **guarde** a senha do banco, região **South America (São Paulo)** → **Create new project** e aguarde 1 a 2 minutos.
3. Menu **SQL Editor** → **New query** → cole todo o conteúdo do arquivo `supabase/schema.sql` (ou `supabase-script.txt`) → **Run**. Deve aparecer *Success*.
4. Menu **Authentication → Users → Add user → Create new user**: digite o **e-mail e a senha da Vânia**, marque **Auto Confirm User** → **Create user**.
5. Volte ao **SQL Editor** → **New query** e rode (troque pelo e-mail criado no passo 4):
   ```sql
   insert into public.admins (user_id)
   select id from auth.users where email = 'EMAIL_DA_ADMINISTRADORA';
   ```
   Para dar acesso a outra pessoa depois, repita com o e-mail dela.
6. **Segurança:** em **Authentication → Sign In / Providers → Email**, desligue **Allow new users to sign up**. Assim ninguém consegue criar contas por conta própria.
7. Copie a **Project URL** e a chave **anon public** em **Project Settings → API** (guarde no bloco de notas).

### Parte 2 · GitHub (enviar o projeto)
O GitHub no iPhone não envia pastas, então usamos um truque: você sobe **dois arquivos** e o próprio GitHub descompacta o projeto.
1. Em github.com crie um repositório: **+ → New repository**, nome `vania-modas-loja`, **Create repository**.
2. Na página do repositório: **Add file → Create new file**. No campo do nome digite exatamente `.github/workflows/descompactar.yml` (as barras criam as pastas). Cole o texto do arquivo `descompactar.yml` e toque em **Commit changes → Commit**.
3. Salve o arquivo **projeto.zip** no app **Arquivos** do iPhone (não descompacte).
4. No repositório: **Add file → Upload files → choose your files**, selecione `projeto.zip` em **Arquivos** → aguarde → **Commit changes**.
5. Abra a aba **Actions**: o fluxo *Descompactar projeto* roda por cerca de 30 segundos e fica verde. Volte em **Code**: você verá as pastas `app`, `components`, `lib`, `supabase` e o `package.json`.
   - Se aparecer erro de permissão: **Settings → Actions → General → Workflow permissions → Read and write permissions → Save**, depois **Actions → Descompactar projeto → Re-run all jobs**.

### Parte 3 · Vercel (publicar)
1. vercel.com → **Sign Up → Continue with GitHub** (plano Hobby gratuito).
2. **Add New… → Project** → escolha `vania-modas-loja` → **Import**.
3. Confirme **Framework Preset: Next.js**. Abra **Environment Variables** e adicione as 3 variáveis da tabela acima (nome e valor).
4. **Deploy** e aguarde 1 a 3 minutos. Se der erro, abra o log e envie o texto do erro.
5. Abra o endereço da loja. Depois, em **Settings → Environment Variables**, ajuste `NEXT_PUBLIC_SITE_URL` com esse endereço e faça **Deployments → ⋯ → Redeploy**.
6. Se já tem um site antigo publicado na Vercel com o domínio da loja, mova o domínio em **Settings → Domains** do projeto novo.

### Parte 4 · Primeiro uso
1. Acesse `SEU-SITE.vercel.app/admin/login` e entre com o e-mail e a senha do passo 4 da Parte 1.
2. **Configurações**: confira o WhatsApp (já vem 5577999911439), Instagram, endereço, horários e o banner promocional.
3. **Produtos → Novo produto**: preencha, escolha as fotos (câmera ou galeria), adicione as variações de tamanho e cor com o estoque e salve.
4. Dica: no Safari, **Compartilhar → Adicionar à Tela de Início** para abrir o painel como um aplicativo.

## Rotina de pedidos
Novo pedido aparece em **Pedidos** com status *Novo*. Depois de combinar com a cliente pelo WhatsApp, mude para **Confirmado**: o estoque é baixado e o produto entra em “mais vendidos”. **Cancelado** depois de confirmado devolve o estoque.

## Rodar no computador (opcional)
```bash
npm install
cp .env.example .env.local   # preencha com os valores do Supabase
npm run dev
```

## Observações
- Os produtos começam **vazios**: nenhuma peça fictícia é criada.
- A loja atualiza em até 30 segundos depois de uma alteração no painel.
- O estoque só é validado na criação do pedido e baixado na confirmação; reservas não são feitas.
