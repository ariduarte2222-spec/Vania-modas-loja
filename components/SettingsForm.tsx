"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useRef } from "react";
const F: [string, string, boolean][] = [["store_name", "Nome da loja", false], ["whatsapp", "WhatsApp (somente números, com 55 + DDD)", false], ["instagram", "Instagram (sem @)", false], ["address", "Endereço", false], ["hours", "Horários de atendimento", false], ["delivery_info", "Informações de entrega", true], ["promo_title", "Título do banner promocional", false], ["promo_text", "Texto do banner promocional", true]];
export default function SettingsForm({ s }: { s: any }) {
  const router = useRouter(); const [v, setV] = useState<any>(s || {}); const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null); const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  async function resize(file: File): Promise<Blob> {
    try {
      const url = URL.createObjectURL(file);
      const img: HTMLImageElement = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const sc = Math.min(1, 2000 / Math.max(img.width, img.height));
      const c = document.createElement("canvas"); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
      c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      const b: Blob | null = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85)); return b || file;
    } catch { return file; }
  }
  async function pickHero(files: FileList | null) {
    if (!files?.[0]) return; setBusy(true); setMsg({ t: "Enviando foto...", ok: true });
    const sb = createClient(); const blob = await resize(files[0]); const path = `site/topo-${crypto.randomUUID()}.jpg`;
    const { error } = await sb.storage.from("product-images").upload(path, blob, { contentType: "image/jpeg" });
    if (error) { setBusy(false); return setMsg({ t: "Erro ao enviar a foto: " + error.message, ok: false }); }
    const url = sb.storage.from("product-images").getPublicUrl(path).data.publicUrl;
    const old = v.hero_image_path;
    const { error: e2 } = await sb.from("store_settings").upsert({ id: 1, hero_image_url: url, hero_image_path: path }, { onConflict: "id" });
    if (e2) { setBusy(false); return setMsg({ t: e2.message, ok: false }); }
    if (old) await sb.storage.from("product-images").remove([old]);
    setV({ ...v, hero_image_url: url, hero_image_path: path }); setBusy(false);
    setMsg({ t: "Foto do topo atualizada. O site muda em até 30 segundos.", ok: true }); router.refresh();
    if (fileRef.current) fileRef.current.value = "";
  }
  async function removeHero() {
    if (!confirm("Remover a foto do topo?")) return; setBusy(true); const sb = createClient();
    await sb.from("store_settings").upsert({ id: 1, hero_image_url: "", hero_image_path: "" }, { onConflict: "id" });
    if (v.hero_image_path) await sb.storage.from("product-images").remove([v.hero_image_path]);
    setV({ ...v, hero_image_url: "", hero_image_path: "" }); setBusy(false); setMsg({ t: "Foto removida.", ok: true }); router.refresh();
  }
  async function save() {
    const wa = String(v.whatsapp || "").replace(/\D/g, "");
    if (wa.length < 10) return setMsg({ t: "Informe o WhatsApp com 55 + DDD + número.", ok: false });
    setBusy(true);
    const row: any = { id: 1, whatsapp: wa, instagram: String(v.instagram || "").replace("@", "").trim() };
    F.forEach(([k]) => { if (!(k in row)) row[k] = String(v[k] || "").trim(); });
    delete row.hero_image_url; delete row.hero_image_path;
    const { error } = await createClient().from("store_settings").upsert(row, { onConflict: "id" });
    setBusy(false);
    if (error) setMsg({ t: error.message, ok: false }); else { setMsg({ t: "Configurações salvas. O site atualiza em até 30 segundos.", ok: true }); router.refresh(); }
  }
  return (
    <>
    <div className="box"><h2>Foto do topo do site</h2>
      <p style={{ color: "var(--mut)", fontSize: 14 }}>Aparece no banner principal, onde fica “Vista-se para impressionar.”. Use uma foto na horizontal (ou vertical) bonita da coleção.</p>
      {v.hero_image_url ? <img className="preview" src={v.hero_image_url} alt="Foto do topo" /> : <p style={{ color: "var(--mut)" }}>Nenhuma foto escolhida. O site usa o fundo rosado padrão.</p>}
      <input ref={fileRef} type="file" accept="image/*" onChange={(e) => pickHero(e.target.files)} />
      {v.hero_image_url && <p><button type="button" className="btn o sm" disabled={busy} onClick={removeHero}>Remover foto</button></p>}
    </div>
    <div className="box">
      {F.map(([k, label, area]) => (<div key={k}><label>{label}</label>{area ? <textarea rows={3} value={v[k] || ""} onChange={(e) => setV({ ...v, [k]: e.target.value })} /> : <input value={v[k] || ""} onChange={(e) => setV({ ...v, [k]: e.target.value })} />}</div>))}
      {msg && <div className={"msg " + (msg.ok ? "ok" : "err")}>{msg.t}</div>}
      <p><button className="btn" disabled={busy} onClick={save}>{busy ? "Salvando..." : "Salvar"}</button></p>
    </div>
    </>
  );
}
