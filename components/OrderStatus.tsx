"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
export default function OrderStatus({ id, status }: { id: string; status: string }) {
  const router = useRouter(); const [busy, setBusy] = useState(false); const [err, setErr] = useState("");
  async function change(v: string) {
    setBusy(true); setErr("");
    const { error } = await createClient().from("orders").update({ status: v }).eq("id", id);
    setBusy(false); if (error) setErr(error.message); else router.refresh();
  }
  return (<div><select value={status} disabled={busy} onChange={(e) => change(e.target.value)} style={{ maxWidth: 220 }}>
    <option value="novo">Novo</option><option value="confirmado">Confirmado (baixa estoque)</option><option value="entregue">Entregue</option><option value="cancelado">Cancelado</option></select>
    {err && <div className="msg err">{err}</div>}</div>);
}
