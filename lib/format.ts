export const brl = (n: number) => Number(n).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const unit = (p: { price: number; promo_price: number | null }) => (p.promo_price ?? p.price);
export const onlyDigits = (s: string) => (s || "").replace(/\D/g, "");
export function slugify(s: string) {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}
export function waLink(number: string, text: string) {
  return "https://wa.me/" + onlyDigits(number) + "?text=" + encodeURIComponent(text);
}
export function customerWa(phone: string) {
  const d = onlyDigits(phone);
  return "https://wa.me/" + (d.length <= 11 ? "55" + d : d);
}
