export type Variant = { id: string; size: string; color: string; color_hex: string; stock: number };
export type Product = {
  id: string; name: string; slug: string; description: string; price: number; promo_price: number | null;
  is_new: boolean; is_featured: boolean; active: boolean; sales_count: number; created_at: string;
  category: string; categorySlug: string; images: string[]; variants: Variant[];
};
export type Category = { id: string; name: string; slug: string; position: number; active: boolean };
export type Settings = {
  store_name: string; whatsapp: string; instagram: string; address: string; hours: string;
  delivery_info: string; promo_title: string; promo_text: string; hero_image_url: string; hero_image_path: string;
};
export const DEFAULT_SETTINGS: Settings = {
  store_name: "Vânia Modas", whatsapp: "", instagram: "", address: "", hours: "", delivery_info: "",
  promo_title: "Peças selecionadas com condições especiais",
  promo_text: "Fale com a gente pelo WhatsApp e confira as ofertas da semana.",
  hero_image_url: "", hero_image_path: ""
};
