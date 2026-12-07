import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { brl, customerWa } from "@/lib/format";
import OrderStatus from "@/components/OrderStatus";

const ST = ["novo", "confirmado", "entregue", "cancelado"];
export default async function Pedidos({ searchParams }: { searchParams: { status?: string } }) {
  const sb = createClient();
  const st = ST.includes(searchParams.status || "") ? searchParams.status! : "";
  let q = sb.from("orders").select("*, order_items(*)").order("created_at", { ascending: false }).limit(300);
  if (st) q = q.eq("status", st);
  const { data } = await q;
  const list: any[] = data || [];
  const vendas = list.filter((o) => o.status === "confirmado" || o.status === "entregue");
  const total = vendas.reduce((a, o) => a + Number(o.total), 0);
  return (
    <>
      <h1>Pedidos</h1>
      <div className="ostat">
        <Link href="/admin/pedidos" className={!st ? "on" : ""}>Todos</Link>
        {ST.map((s) => <Link key={s} href={`/admin/pedidos?status=${s}`} className={st === s ? "on" : ""}>{s[0].toUpperCase() + s.slice(1)}</Link>)}
      </div>
      <div className="box"><b>{vendas.length}</b> venda(s) confirmada(s)/entregue(s) nesta lista · total <b>{brl(total)}</b>
        <p style={{ fontSize: 12, color: "var(--mut)", margin: "6px 0 0" }}>Ao marcar como “Confirmado”, o estoque é baixado e o produto entra em “mais vendidos”. Se cancelar depois, o estoque volta.</p></div>
      {!list.length && <div className="box" style={{ color: "var(--mut)" }}>Nenhum pedido por aqui.</div>}
      {list.map((o) => (
        <div className="box" key={o.id}>
          <div className="row" style={{ justifyContent: "space-between" }}>
            <b>Pedido nº {o.number}</b><span style={{ fontSize: 13, color: "var(--mut)" }}>{new Date(o.created_at).toLocaleString("pt-BR")}</span>
          </div>
          <p style={{ margin: "6px 0" }}>{o.customer_name} · {o.phone} · {o.city}<br />Entrega: {o.delivery}{o.notes ? <><br />Obs.: {o.notes}</> : null}</p>
          {(o.order_items || []).map((i: any) => <div key={i.id} className="row" style={{ fontSize: 14, margin: "6px 0", flexWrap: "nowrap" }}>{i.image_url ? <img className="oth" src={i.image_url} alt="" /> : null}<span>{i.quantity}x {i.product_name} · {i.size} · {i.color} · {brl(i.unit_price * i.quantity)}</span></div>)}
          <p style={{ margin: "8px 0" }}><b>Total: {brl(o.total)}</b></p>
          <div className="row"><OrderStatus id={o.id} status={o.status} /><a className="btn o sm" href={customerWa(o.phone)} target="_blank" rel="noopener">Chamar no WhatsApp</a></div>
        </div>
      ))}
    </>
  );
}
