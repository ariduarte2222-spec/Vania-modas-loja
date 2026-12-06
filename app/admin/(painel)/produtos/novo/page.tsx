import ProductForm from "@/components/ProductForm";
import { createClient } from "@/lib/supabase/server";
export default async function Novo() {
  const { data } = await createClient().from("categories").select("*").order("position");
  return <ProductForm categories={data || []} />;
}
