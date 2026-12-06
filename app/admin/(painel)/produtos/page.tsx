import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { brl } from "@/lib/format";
import ProductRowActions from "@/components/ProductRowActions";

export default async function Produtos() {
  const { data } = await createClient().from("products").select("id,name,price,promo_price,active,categories(name),product_images(url,path,is_main,position),product_variants(stock)").order("created_at", { ascending: false });
  const list: any[] = data || [];
  return (
    <>
      <h1>Produtos</h1>
      <Link className="btn" href="/admin/produtos/novo">+ Novo produto</Link>
      <div className="box" style={{ marginTop: 14 }}>
        {!list.length && <p style={{ color: "var(--mut)" }}>Nenhum produto cadastrado.</p>}
        {list.map((p) => {
          const imgs = [...(p.product_images || [])].sort((a: any, b: any) => (b.is_main ? 1 : 0) - (a.is_main ? 1 : 0));
          const stock = (p.product_variants || []).reduce((a: number, v: any) => a + v.stock, 0);
          return (
            <div className="arow" key={p.id}>
              <div className="th2">{imgs[0] && <img src={imgs[0].url} alt="" />}</div>
              <div>
                <Link href={`/admin/produtos/${p.id}`}><b>{p.name}</b></Link><br />
                <span style={{ fontSize: 13 }}>{p.promo_price != null ? <><s>{brl(p.price)}</s> {brl(p.promo_price)}</> : brl(p.price)} · {p.categories?.name || "Sem categoria"}</span><br />
                <span className={"pill " + (p.active ? "g" : "r")}>{p.active ? "Ativo" : "Indisponível"}</span>
                <span className={"pill " + (stock > 0 ? "" : "r")}>Estoque: {stock}</span>
                <ProductRowActions id={p.id} active={p.active} paths={imgs.map((i: any) => i.path)} />
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
