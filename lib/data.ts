import { supabasePublic, isConfigured } from "./supabase/public";
import { Category, DEFAULT_SETTINGS, Product, Settings } from "./types";

const SELECT = "*, categories(name,slug), product_images(url,is_main,position), product_variants(id,size,color,color_hex,stock)";

export function normalize(r: any): Product {
  const imgs = [...(r.product_images || [])].sort((a: any, b: any) => (b.is_main ? 1 : 0) - (a.is_main ? 1 : 0) || a.position - b.position);
  return {
    id: r.id, name: r.name, slug: r.slug, description: r.description || "", price: Number(r.price),
    promo_price: r.promo_price == null ? null : Number(r.promo_price), is_new: r.is_new, is_featured: r.is_featured,
    active: r.active, sales_count: r.sales_count || 0, created_at: r.created_at,
    category: r.categories?.name || "", categorySlug: r.categories?.slug || "",
    images: imgs.map((i: any) => i.url),
    variants: (r.product_variants || []).map((v: any) => ({ id: v.id, size: v.size, color: v.color, color_hex: v.color_hex, stock: v.stock }))
  };
}

export async function getSettings(): Promise<Settings> {
  if (!isConfigured()) return DEFAULT_SETTINGS;
  const { data } = await supabasePublic().from("store_settings").select("*").eq("id", 1).maybeSingle();
  return { ...DEFAULT_SETTINGS, ...(data || {}) } as Settings;
}

export async function getStore() {
  if (!isConfigured()) return { configured: false, categories: [] as Category[], products: [] as Product[] };
  const sb = supabasePublic();
  const [c, p] = await Promise.all([
    sb.from("categories").select("*").eq("active", true).order("position"),
    sb.from("products").select(SELECT).eq("active", true).order("created_at", { ascending: false })
  ]);
  return { configured: true, categories: (c.data || []) as Category[], products: (p.data || []).map(normalize) };
}

export async function getCategories(): Promise<Category[]> {
  if (!isConfigured()) return [];
  const { data } = await supabasePublic().from("categories").select("*").eq("active", true).order("position");
  return (data || []) as Category[];
}

export async function getProduct(slug: string) {
  if (!isConfigured()) return null;
  const { data } = await supabasePublic().from("products").select(SELECT).eq("slug", slug).eq("active", true).maybeSingle();
  return data ? normalize(data) : null;
}
export { SELECT };
