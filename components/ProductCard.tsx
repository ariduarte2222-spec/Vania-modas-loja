import Link from "next/link";
import { Product } from "@/lib/types";
import { brl } from "@/lib/format";
export const inStock = (p: Product) => p.variants.some((v) => v.stock > 0);
export default function ProductCard({ p, fav, onFav }: { p: Product; fav?: boolean; onFav?: (id: string) => void }) {
  return (
    <article className="card">
      <Link href={`/produto/${p.slug}`} className="ph" aria-label={`Ver ${p.name}`}>
        {p.images[0] ? <img src={p.images[0]} alt={p.name} loading="lazy" /> : <span>VM</span>}
      </Link>
      {!inStock(p) ? <span className="tag">Esgotado</span> : p.is_new ? <span className="tag">Novo</span> : p.promo_price != null ? <span className="tag" style={{ background: "var(--rose)" }}>Oferta</span> : null}
      {onFav && <button className={"fv" + (fav ? " on" : "")} onClick={() => onFav(p.id)} aria-label="Favoritar">{fav ? "♥" : "♡"}</button>}
      <h3>{p.name}</h3>
      <div className="pr">{p.promo_price != null ? <><s>{brl(p.price)}</s><b>{brl(p.promo_price)}</b></> : brl(p.price)}</div>
    </article>
  );
}
