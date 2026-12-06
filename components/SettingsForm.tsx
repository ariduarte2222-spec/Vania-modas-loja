"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
const F: [string, string, boolean][] = [["store_name", "Nome da loja", false], ["whatsapp", "WhatsApp (somente números, com 55 + DDD)", false], ["instagram", "Instagram (sem @)", false], ["address", "Endereço", false], ["hours", "Horários de atendimento", false], ["delivery_info", "Informações de entrega", true], ["promo_title", "Título do banner promocional", false], ["promo_text", "Texto do banner promocional", true]];
export default function SettingsForm({ s }: { s: any }) {
  const router = useRouter(); const [v, setV] = useState<any>(s || {}); const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null); const [busy, setBusy] = useState(false);
  async function save() {
    const wa = String(v.whatsapp || "").replace(/\D/g, "");
    if (wa.length < 10) return setMsg({ t: "Informe o WhatsApp com 55 + DDD + número.", ok: false });
    setBusy(true);
    const row: any = { id: 1, whatsapp: wa, instagram: String(v.instagram || "").replace("@", "").trim() };
    F.forEach(([k]) => { if (!(k in row)) row[k] = String(v[k] || "").trim(); });
    const { error } = await createClient().from("store_settings").upsert(row, { onConflict: "id" });
    setBusy(false);
    if (error) setMsg({ t: error.message, ok: false }); else { setMsg({ t: "Configurações salvas. O site atualiza em até 30 segundos.", ok: true }); router.refresh(); }
  }
  return (
    <div className="box">
      {F.map(([k, label, area]) => (<div key={k}><label>{label}</label>{area ? <textarea rows={3} value={v[k] || ""} onChange={(e) => setV({ ...v, [k]: e.target.value })} /> : <input value={v[k] || ""} onChange={(e) => setV({ ...v, [k]: e.target.value })} />}</div>))}
      {msg && <div className={"msg " + (msg.ok ? "ok" : "err")}>{msg.t}</div>}
      <p><button className="btn" disabled={busy} onClick={save}>{busy ? "Salvando..." : "Salvar"}</button></p>
    </div>
  );
}
