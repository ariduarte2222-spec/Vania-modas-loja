"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function Login() {
  const router = useRouter();
  const [err, setErr] = useState(""); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setErr(""); setBusy(true);
    const f = new FormData(e.currentTarget);
    const { error } = await createClient().auth.signInWithPassword({ email: String(f.get("email")).trim(), password: String(f.get("password")) });
    setBusy(false);
    if (error) { setErr("E-mail ou senha incorretos."); return; }
    router.push("/admin"); router.refresh();
  }
  return (
    <main className="cfg" style={{ textAlign: "left", maxWidth: 380 }}>
      <h1 className="logo" style={{ fontSize: 28, textAlign: "center" }}>VÂNIA <b>MODAS</b></h1>
      <p className="sub" style={{ textAlign: "center" }}>Área administrativa</p>
      <form onSubmit={submit}>
        <label>E-mail</label><input name="email" type="email" required autoComplete="username" />
        <label>Senha</label><input name="password" type="password" required autoComplete="current-password" />
        {err && <div className="msg err">{err}</div>}
        <br /><button className="btn" style={{ width: "100%" }} disabled={busy}>{busy ? "Entrando..." : "Entrar"}</button>
      </form>
    </main>
  );
}
