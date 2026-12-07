"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";
import { createClient } from "@/lib/supabase/client";
import { brl } from "@/lib/format";
import { waLink } from "@/lib/format";
import { buildMessage } from "@/lib/whatsapp";

export type BagItem = { variantId: string; slug: string; name: string; image: string; size: string; color: string; price: number; qty: number; max: number };
type Ctx = { items: BagItem[]; count: number; total: number; add: (i: BagItem) => void; openBag: (step?: 1 | 2) => void; toast: (t: string) => void };
const C = createContext<Ctx>({ items: [], count: 0, total: 0, add: () => {}, openBag: () => {}, toast: () => {} });
export const useBag = () => useContext(C);

export default function BagProvider({ whatsapp, children }: { whatsapp: string; children: ReactNode }) {
  const [items, setItems] = useState<BagItem[]>([]);
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => { try { setItems(JSON.parse(localStorage.getItem("vm_bag") || "[]")); } catch {} setReady(true); }, []);
  useEffect(() => { if (ready) try { localStorage.setItem("vm_bag", JSON.stringify(items)); } catch {} }, [items, ready]);
  useEffect(() => { document.body.style.overflow = open ? "hidden" : ""; }, [open]);

  const toast = (t: string) => { setMsg(t); setTimeout(() => setMsg(""), 2200); };
  const total = items.reduce((a, b) => a + b.price * b.qty, 0);
  const count = items.reduce((a, b) => a + b.qty, 0);
  const add = (i: BagItem) => setItems((l) => {
    const e = l.find((x) => x.variantId === i.variantId);
    if (e) return l.map((x) => x.variantId === i.variantId ? { ...x, qty: Math.min(x.qty + i.qty, i.max), max: i.max, price: i.price } : x);
    return [...l, { ...i, qty: Math.min(i.qty, i.max) }];
  });
  const setQty = (id: string, d: number) => setItems((l) => l.map((x) => x.variantId === id ? { ...x, qty: Math.max(1, Math.min(x.max, 20, x.qty + d)) } : x));
  const remove = (id: string) => setItems((l) => l.filter((x) => x.variantId !== id));
  const openBag = (s: 1 | 2 = 1) => { setErr(""); setStep(s); setOpen(true); };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setBusy(true);
    const f = new FormData(e.currentTarget);
    const cust = { name: String(f.get("name") || "").trim(), phone: String(f.get("phone") || "").trim(), city: String(f.get("city") || "").trim(), delivery: String(f.get("delivery") || ""), notes: String(f.get("notes") || "").trim() };
    const { data, error } = await createClient().rpc("create_order", { p_customer: cust, p_items: items.map((i) => ({ variant_id: i.variantId, quantity: i.qty })) });
    setBusy(false);
    if (error || !data) { setErr(error?.message || "Não foi possível registrar o pedido. Tente novamente."); return; }
    const text = buildMessage(data as any, cust, window.location.origin);
    setItems([]); setOpen(false);
    window.location.href = waLink(whatsapp, text);
  }

  return (
    <C.Provider value={{ items, count, total, add, openBag, toast }}>
      {children}
      {open && (
        <div className="ov on" id="bag" onClick={(e) => { if (e.target === e.currentTarget) setOpen(false); }}>
          <div className="sheet" role="dialog" aria-label="Sacola">
            <button className="x" onClick={() => setOpen(false)} aria-label="Fechar">×</button>
            <h2>Sacola</h2>
            {!items.length ? (
              <div className="empty">Sua sacola está vazia.<br /><br /><button className="btn o" onClick={() => setOpen(false)}>Continuar comprando</button></div>
            ) : step === 2 ? (
              <form onSubmit={submit}>
                <label>Nome</label><input name="name" required autoComplete="name" maxLength={120} />
                <label>Telefone</label><input name="phone" required type="tel" autoComplete="tel" maxLength={30} />
                <label>Cidade</label><input name="city" required maxLength={120} />
                <label>Forma de entrega</label>
                <select name="delivery"><option>Retirada na loja</option><option>Entrega</option></select>
                <label>Observações (opcional)</label><textarea name="notes" rows={2} maxLength={500} />
                <p><b>Total: {brl(total)}</b></p>
                {err && <div className="msg err">{err}</div>}
                <button className="btn" style={{ width: "100%" }} disabled={busy}>{busy ? "Registrando..." : "Enviar pedido pelo WhatsApp"}</button>
                <p style={{ fontSize: 12, color: "var(--mut)" }}>O pedido só é confirmado após o atendimento no WhatsApp.</p>
                <button type="button" className="btn o" onClick={() => setStep(1)}>Voltar</button>
              </form>
            ) : (
              <>
                {items.map((b) => (
                  <div className="ln" key={b.variantId}>
                    <div className="ph" style={{ aspectRatio: "3/4" }}>{b.image ? <img src={b.image} alt="" /> : <span>VM</span>}</div>
                    <div><b>{b.name}</b><br />Tam. {b.size} · {b.color}<br />{brl(b.price)}
                      <div className="row" style={{ marginTop: 4 }}>
                        <div className="q"><button onClick={() => setQty(b.variantId, -1)}>−</button><span>{b.qty}</span><button onClick={() => setQty(b.variantId, 1)}>+</button></div>
                        <button className="ic" style={{ fontSize: 13, textDecoration: "underline" }} onClick={() => remove(b.variantId)}>Remover</button>
                      </div>
                    </div>
                  </div>
                ))}
                <p style={{ fontSize: 18 }}><b>Subtotal: {brl(total)}</b></p>
                <div className="row"><button className="btn" onClick={() => setStep(2)}>Finalizar pedido</button><button className="btn o" onClick={() => setOpen(false)}>Continuar comprando</button></div>
              </>
            )}
          </div>
        </div>
      )}
      <div id="toast" className={msg ? "on" : ""} role="status">{msg}</div>
    </C.Provider>
  );
}
