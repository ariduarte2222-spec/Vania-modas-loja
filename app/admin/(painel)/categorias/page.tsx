import CategoriesManager from "@/components/CategoriesManager";
import { createClient } from "@/lib/supabase/server";
export default async function Categorias() {
  const { data } = await createClient().from("categories").select("*").order("position");
  return (<><h1>Categorias</h1><p style={{ color: "var(--mut)" }}>Toque no nome para renomear. “Novidades” aparece automaticamente na loja.</p><CategoriesManager list={data || []} /></>);
}
