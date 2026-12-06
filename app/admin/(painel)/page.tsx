import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { brl } from "@/lib/format";

export default async function Painel() {
  const sb = createClient();
  const [prods, orders, newest] = await Promise.all([
    sb.from("products").select("id,name,active,is_featured,sales_count,created_at,product_variants(stock)").order("created_at", { ascending: false }),
    sb.from("orders").select("id,total,status,created_at"),
    sb.from("products").select("id,name,created_at").order("created_at", { ascending: false }).limit(5)
  ]);
  const P: any[] = prods.data || []; const O: any[] = orders.data || [];
  const noStock = P.filter((p) => !(p.product_variants || []).some((v: any) => v.stock > 0));
  const sold = O.filter((o) => o.status === "confirmado" || o.status === "entregue");
  const revenue = sold.reduce((a, o) => a + Number(o.total), 0);
  const top = [...P].filter((p) => p.sales_count > 0).sort((a, b) => b.sales_count - a.sales_count).slice(0, 5);
  return (
    <>
      <h1>Painel</h1>
      <div className="stats">
        <div className="stat"><b>{P.length}</b><span>Produtos</span></div>
        <div className="stat"><b>{P.filter((p) => p.active).length}</b><span>Ativos</span></div>
        <div className="stat"><b>{noStock.length}</b><span>Sem estoque</span></div>
        <div className="stat"><b>{P.filter((p) => p.is_featured).length}</b><span>Em destaque</span></div>
        <div className="stat"><b>{O.length}</b><span>Pedidos</span></div>
        <div className="stat"><b>{O.filter((o) => o.status === "novo").length}</b><span>Pedidos novos</span></div>
        <div className="stat"><b>{sold.length}</b><span>Vendas confirmadas</span></div>
        <div className="stat"><b>{brl(revenue)}</b><span>Total vendido</span></div>
      </div>
      <div className="row" style={{ margin: "14px 0" }}><Link className="btn" href="/admin/produtos/novo">+ Novo produto</Link><Link className="btn o" href="/admin/pedidos">Ver pedidos</Link></div>
      <div className="box"><h2>Mais vendidos</h2>{top.length ? top.map((p) => <p key={p.id} style={{ margin: "6px 0" }}>{p.name} · <b>{p.sales_count}</b> un.</p>) : <p style={{ color: "var(--mut)" }}>As vendas aparecem aqui depois que você confirma pedidos.</p>}</div>
      <div className="box"><h2>Últimos produtos</h2>{(newest.data || []).length ? (newest.data || []).map((p: any) => <p key={p.id} style={{ margin: "6px 0" }}><Link href={`/admin/produtos/${p.id}`}>{p.name}</Link></p>) : <p style={{ color: "var(--mut)" }}>Nenhum produto ainda. Cadastre o primeiro!</p>}</div>
    </>
  );
}
