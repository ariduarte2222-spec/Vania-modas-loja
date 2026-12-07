"use client";
import { useEffect, useMemo } from "react";
import { Product } from "@/lib/types";
import { unit } from "@/lib/format";
import ProductCard, { inStock } from "./ProductCard";
import { useFavs } from "./useFavs";
import { useFilters } from "./FiltersProvider";

export default function Storefront({ products, promoTitle, promoText, instagram }: { products: Product[]; promoTitle: string; promoText: string; instagram: string }) {
  const { favs, toggle } = useFavs();
  const { f, reset, active, categories, setOpts, setMenu } = useFilters();
  const sizes = useMemo(() => Array.from(new Set(products.flatMap((p) => p.variants.map((v) => v.size)))), [products]);
  const colors = useMemo(() => Array.from(new Set(products.flatMap((p) => p.variants.map((v) => v.color)))), [products]);
  useEffect(() => { setOpts({ sizes, colors }); return () => setOpts(null); }, [sizes, colors]);

  const list = useMemo(() => {
    let l = products.filter((p) =>
      (!f.q || (p.name + " " + p.category).toLowerCase().includes(f.q.toLowerCase())) &&
      (!f.cat || (f.cat === "__novidades" ? p.is_new : p.categorySlug === f.cat)) &&
      (!f.size || p.variants.some((v) => v.size === f.size)) && (!f.color || p.variants.some((v) => v.color === f.color)) &&
      (!f.onlyStock || inStock(p)) && (!f.onlyFav || favs.includes(p.id)));
    if (f.price) { const [a, b] = f.price.split("-").map(Number); l = l.filter((p) => unit(p) >= a && unit(p) < b); }
    const s = [...l];
    if (f.sort === "a") s.sort((x, y) => unit(x) - unit(y)); else if (f.sort === "d") s.sort((x, y) => unit(y) - unit(x));
    else if (f.sort === "p") s.sort((x, y) => y.sales_count - x.sales_count); else s.sort((x, y) => +new Date(y.created_at) - +new Date(x.created_at));
    return s;
  }, [products, f, favs]);

  const grid = (l: Product[], empty = "Nenhuma peça encontrada.") => (
    <div className="grid">{l.length ? l.map((p) => <ProductCard key={p.id} p={p} fav={favs.includes(p.id)} onFav={toggle} />) : <div className="empty">{empty}</div>}</div>
  );
  const top = [...products].sort((a, b) => b.sales_count - a.sales_count).slice(0, 4);
  const catName = f.cat === "__novidades" ? "Novidades" : categories.find((c) => c.slug === f.cat)?.name;
  return (
    <>
      {products.some((p) => p.is_new) && <section id="novidades"><h2>Novidades</h2><p className="sub">Acabaram de chegar</p>{grid(products.filter((p) => p.is_new).slice(0, 8))}</section>}
      {top.some((p) => p.sales_count > 0) && <section><h2>Mais vendidos</h2><p className="sub">As queridinhas das clientes</p>{grid(top.filter((p) => p.sales_count > 0))}</section>}
      <div className="promo"><h2>{promoTitle}</h2><p>{promoText}</p></div>
      {products.some((p) => p.is_featured) && <section><h2>Peças selecionadas</h2><p className="sub">Escolhidas a dedo pela loja</p>{grid(products.filter((p) => p.is_featured).slice(0, 8))}</section>}
      <section id="colecao"><h2>{catName ? catName : "Coleção completa"}</h2>
        <p className="sub">{list.length} peça(s) · toque em ⋯ no topo para categorias e filtros</p>
        {active > 0 && <div className="fbar"><button className="chip on" onClick={() => setMenu(true)}>Filtros ativos: {active}</button><button className="chip" onClick={reset}>Limpar</button></div>}
        {grid(list, products.length ? "Nenhuma peça encontrada." : "Em breve novas peças por aqui.")}</section>
      <section id="sobre" style={{ textAlign: "center", maxWidth: 640 }}><h2>A loja</h2>
        <p className="sub">Moda feminina com elegância no dia a dia: vestidos longos e curtos, conjuntos, looks casuais e peças para ocasiões especiais.</p>
        {instagram && <a className="btn o" target="_blank" rel="noopener" href={"https://www.instagram.com/" + instagram.replace("@", "")}>Siga no Instagram</a>}</section>
    </>
  );
}
