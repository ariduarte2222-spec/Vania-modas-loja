import { notFound } from "next/navigation";
import type { Metadata } from "next";
import ProductView from "@/components/ProductView";
import Footer from "@/components/Footer";
import { getProduct, getSettings, getStore } from "@/lib/data";
import { brl, unit } from "@/lib/format";

export const revalidate = 30;

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await getProduct(params.slug);
  if (!p) return { title: "Produto não encontrado" };
  const desc = (p.description || `${p.name} na Vânia Modas.`).slice(0, 150) + ` ${brl(unit(p))}`;
  return { title: p.name, description: desc, openGraph: { title: p.name, description: desc, images: p.images[0] ? [p.images[0]] : [] }, alternates: { canonical: `/produto/${p.slug}` } };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const p = await getProduct(params.slug);
  if (!p) notFound();
  const [store, settings] = await Promise.all([getStore(), getSettings()]);
  const related = store.products.filter((x) => x.categorySlug === p.categorySlug && x.id !== p.id).slice(0, 4);
  return (<main><ProductView p={p} related={related} /><Footer s={settings} /></main>);
}
