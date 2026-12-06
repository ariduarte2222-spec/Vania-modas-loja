import { notFound } from "next/navigation";
import ProductForm from "@/components/ProductForm";
import { createClient } from "@/lib/supabase/server";
export default async function Editar({ params }: { params: { id: string } }) {
  const sb = createClient();
  const [p, c] = await Promise.all([
    sb.from("products").select("*, product_images(*), product_variants(*)").eq("id", params.id).maybeSingle(),
    sb.from("categories").select("*").order("position")
  ]);
  if (!p.data) notFound();
  return <ProductForm product={p.data} categories={c.data || []} />;
}
