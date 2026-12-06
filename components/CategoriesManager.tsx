"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { slugify } from "@/lib/format";
export default function CategoriesManager({ list }: { list: any[] }) {
  const router = useRouter(); const [name, setName] = useState(""); const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  const sb = createClient();
  async function run(p: PromiseLike<{ error: any }>) { setBusy(true); setErr(""); const { error } = await p; setBusy(false); if (error) setErr(error.message); else router.refresh(); }
  async function add() {
    const n = name.trim(); if (n.length < 2) return setErr("Digite o nome da categoria.");
    await run(sb.from("categories").insert({ name: n, slug: slugify(n), position: (list.at(-1)?.position ?? 0) + 1 })); setName("");
  }
  return (
    <>
      <div className="box"><label>Nova categoria</label><div className="row"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Moda praia" style={{ flex: 1 }} /><button className="btn" disabled={busy} onClick={add}>Adicionar</button></div></div>
      {err && <div className="msg err">{err}</div>}
      <div className="box">
        {list.map((c) => (
          <div className="arow" style={{ gridTemplateColumns: "1fr" }} key={c.id}>
            <div>
              <input defaultValue={c.name} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== c.name) run(sb.from("categories").update({ name: v, slug: slugify(v) }).eq("id", c.id)); }} />
              <div className="row" style={{ marginTop: 6 }}>
                <span className={"pill " + (c.active ? "g" : "r")}>{c.active ? "Visível" : "Oculta"}</span>
                <button className="btn o sm" disabled={busy} onClick={() => run(sb.from("categories").update({ active: !c.active }).eq("id", c.id))}>{c.active ? "Ocultar" : "Mostrar"}</button>
                <button className="btn o sm" disabled={busy} onClick={() => { if (confirm("Excluir categoria? Os produtos ficam sem categoria.")) run(sb.from("categories").delete().eq("id", c.id)); }}>Excluir</button>
              </div>
            </div>
          </div>
        ))}
        {!list.length && <p style={{ color: "var(--mut)" }}>Nenhuma categoria.</p>}
      </div>
    </>
  );
}
