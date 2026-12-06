import SettingsForm from "@/components/SettingsForm";
import { createClient } from "@/lib/supabase/server";
export default async function Config() {
  const { data } = await createClient().from("store_settings").select("*").eq("id", 1).maybeSingle();
  return (<><h1>Configurações da loja</h1><SettingsForm s={data} /></>);
}
