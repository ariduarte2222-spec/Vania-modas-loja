import { redirect } from "next/navigation";
import AdminNav from "@/components/AdminNav";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata = { title: "Painel", robots: { index: false, follow: false } };

export default async function PainelLayout({ children }: { children: React.ReactNode }) {
  const sb = createClient();
  const { data: { user } } = await sb.auth.getUser();
  if (!user) redirect("/admin/login");
  const { data: isAdmin } = await sb.rpc("is_admin");
  if (!isAdmin) {
    return (<div className="cfg"><h1>Sem permissão</h1><p>Seu usuário não é administrador desta loja. Veja no README como cadastrar o primeiro administrador.</p><AdminNav /></div>);
  }
  return (<><AdminNav /><div className="adm">{children}</div></>);
}
