"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
const L = [["/admin", "Painel"], ["/admin/produtos", "Produtos"], ["/admin/pedidos", "Pedidos"], ["/admin/categorias", "Categorias"], ["/admin/configuracoes", "Loja"]];
export default function AdminNav() {
  const path = usePathname(); const router = useRouter();
  async function out() { await createClient().auth.signOut(); router.push("/admin/login"); router.refresh(); }
  return (
    <div className="anav">
      {L.map(([h, t]) => <Link key={h} href={h} className={path === h || (h !== "/admin" && path.startsWith(h)) ? "on" : ""}>{t}</Link>)}
      <span className="sp" /><Link href="/" target="_blank">Ver loja</Link><button onClick={out}>Sair</button>
    </div>
  );
}
