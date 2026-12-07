import Link from "next/link";
import Storefront from "@/components/Storefront";
import Footer from "@/components/Footer";
import { getSettings, getStore } from "@/lib/data";

export const revalidate = 30;

export default async function Home() {
  const [store, settings] = await Promise.all([getStore(), getSettings()]);
  if (!store.configured) {
    return <div className="cfg"><h1>Loja em configuração</h1><p>Defina as variáveis NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_ANON_KEY na Vercel e publique novamente.</p></div>;
  }
  return (
    <main>
      <div className={"hero" + (settings.hero_image_url ? " img" : "")} style={settings.hero_image_url ? { backgroundImage: `linear-gradient(90deg, rgba(0,0,0,.55), rgba(0,0,0,.15)), url(${settings.hero_image_url})` } : undefined}><h1>Vista-se para impressionar.</h1><p>Vestidos, conjuntos e looks para cada ocasião. Escolha suas peças e finalize pelo WhatsApp.</p><Link className="btn" href="/#colecao">Explorar coleção</Link></div>
      <Storefront products={store.products} categories={store.categories} promoTitle={settings.promo_title} promoText={settings.promo_text} instagram={settings.instagram} />
      <Footer s={settings} />
    </main>
  );
}
