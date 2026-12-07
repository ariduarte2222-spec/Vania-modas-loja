import "./globals.css";
import type { Metadata, Viewport } from "next";
import BagProvider from "@/components/BagProvider";
import Header from "@/components/Header";
import { getCategories, getSettings } from "@/lib/data";
import FiltersProvider from "@/components/FiltersProvider";

export const revalidate = 30;
const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: { default: "Vânia Modas | Moda feminina", template: "%s | Vânia Modas" },
  description: "Vestidos, conjuntos e looks para todas as ocasiões. Escolha suas peças e finalize pelo WhatsApp.",
  openGraph: { type: "website", locale: "pt_BR", siteName: "Vânia Modas", title: "Vânia Modas | Moda feminina", description: "Vestidos, conjuntos e looks para todas as ocasiões." }
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#F8F6F2" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [s, categories] = await Promise.all([getSettings(), getCategories()]);
  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600&family=Jost:wght@400;500&display=swap" />
      </head>
      <body>
        <FiltersProvider categories={categories}>
          <BagProvider whatsapp={s.whatsapp}>
            <Header />
            {children}
          </BagProvider>
        </FiltersProvider>
      </body>
    </html>
  );
}
