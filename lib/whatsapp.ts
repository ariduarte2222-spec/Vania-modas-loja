import { brl } from "./format";
export type OrderResult = { id: string; number: number; total: number; items: { name: string; size: string; color: string; quantity: number; unit_price: number; slug?: string; image_url?: string }[] };
export function buildMessage(o: OrderResult, c: { name: string; phone: string; city: string; delivery: string; notes: string }, origin = "") {
  const lines = o.items.map((i) =>
    `${i.name}\nTamanho: ${i.size}\nCor: ${i.color}\nQuantidade: ${i.quantity}\nPreço: ${brl(i.unit_price * i.quantity)}` +
    (i.slug && origin ? `\nVer a peça: ${origin}/produto/${i.slug}` : "")
  ).join("\n\n");
  return `Olá! Gostaria de realizar um pedido na Vânia Modas.\n\nPedido nº ${o.number}\n\nNome: ${c.name}\nTelefone: ${c.phone}\n\nProdutos:\n${lines}\n\nTotal: ${brl(o.total)}\n\nCidade: ${c.city}\n\nEntrega: ${c.delivery}\n\nObservações: ${c.notes || "-"}\n\nAguardo a confirmação do meu pedido!`;
}
