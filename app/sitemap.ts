import type { MetadataRoute } from "next";
import { getStore } from "@/lib/data";
export const revalidate = 3600;
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const { products } = await getStore();
  return [{ url: site, lastModified: new Date() }, ...products.map((p) => ({ url: `${site}/produto/${p.slug}`, lastModified: new Date(p.created_at) }))];
}
