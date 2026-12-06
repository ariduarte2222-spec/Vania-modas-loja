"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
export default function ProductRowActions({ id, active, paths }: { id: string; active: boolean; paths: string[] }) {
  const router = useRouter(); const [busy, setBusy] = useState(false);
  async function toggle() {
    setBusy(true); await createClient().from("products").update({ active: !active }).eq("id", id); setBusy(false); router.refresh();
  }
  async function del() {
    if (!confirm("Excluir este produto? Esta ação não pode ser desfeita.")) return;
    setBusy(true); const sb = createClient();
    if (paths.length) await sb.storage.from("product-images").remove(paths);
    const { error } = await sb.from("products").delete().eq("id", id);
    setBusy(false); if (error) alert(error.message); else router.refresh();
  }
  return (<div className="row" style={{ marginTop: 6 }}>
    <button className="btn o sm" disabled={busy} onClick={toggle}>{active ? "Marcar indisponível" : "Ativar"}</button>
    <button className="btn o sm" disabled={busy} onClick={del}>Excluir</button></div>);
}
