"use client";
import { useMemo, useState } from "react";
import { Category, Product } from "@/lib/types";
import { unit } from "@/lib/format";
import ProductCard, { inStock } from "./ProductCard";
import { useFavs } from "./useFavs";

export default function Storefront({ products, categories, promoTitle, promoText, instagram }: { products: Product[]; categories: Category[]; promoTitle: string; promoText: string; instagram: string }) {
  const { favs, toggle } = useFavs();
  const [q, setQ] = useState(""); const [cat, setCat] = useState(""); const [size, setSize] = useState(""); const [color, setColor] = useState("");
  const [price, setPrice] = useState(""); const [onlyStock, setOnlyStock] = useState(""); const [sort, setSort] = useState("n"); const [onlyFav, setOnlyFav] = useState(false);
  const sizes = useMemo(() => Array.from(new Set(products.flatMap((p) => p.variants.map((v) => v.size)))), [products]);
  const colors = useMemo(() => Array.from(new Set(products.flatMap((p) => p.variants.map((v) => v.color)))), [products]);
  const list = useMemo(() => {
    let l = products.filter((p) =>
      (!q || (p.name + " " + p.category).toLowerCase().includes(q.toLowerCase())) &&
      (!cat || (cat === "__novidades" ? p.is_new : p.categorySlug === cat)) &&
      (!size || p.variants.some((v) => v.size === size)) && (!color || p.variants.some((v) => v.color === color)) &&
      (!onlyStock || inStock(p)) && (!onlyFav || favs.includes(p.id)));
    if (price) { const [a, b] = price.split("-").map(Number); l = l.filter((p) => unit(p) >= a && unit(p) < b); }
    const s = [...l];
    if (sort === "a") s.sort((x, y) => unit(x) - unit(y)); else if (sort === "d") s.sort((x, y) => unit(y) - unit(x));
    else if (sort === "p") s.sort((x, y) => y.sales_count - x.sales_count); else s.sort((x, y) => +new Date(y.created_at) - +new Date(x.created_at));
    return s;
  }, [products, q, cat, size, color, price, onlyStock, sort, onlyFav, favs]);
  const grid = (l: Product[], empty = "Nenhuma peça encontrada.") => (
    <div className="grid">{l.length ? l.map((p) => <ProductCard key={p.id} p={p} fav={favs.includes(p.id)} onFav={toggle} />) : <div className="empty">{empty}</div>}</div>
  );
  const goto = (c: string) => { setCat(c); document.getElementById("colecao")?.scrollIntoView({ behavior: "smooth" }); };
  const top = [...products].sort((a, b) => b.sales_count - a.sales_count).slice(0, 4);
  return (
    <>
      <section><h2>Categorias</h2><p className="sub">Encontre o look ideal</p>
        <div className="cats">{categories.map((c) => <button key={c.id} className="cat" onClick={() => goto(c.slug)}>{c.name}</button>)}<button className="cat" onClick={() => goto("__novidades")}>Novidades</button></div></section>
      {products.some((p) => p.is_new) && <section id="novidades"><h2>Novidades</h2><p className="sub">Acabaram de chegar</p>{grid(products.filter((p) => p.is_new).slice(0, 8))}</section>}
      {top.some((p) => p.sales_count > 0) && <section><h2>Mais vendidos</h2><p className="sub">As queridinhas das clientes</p>{grid(top.filter((p) => p.sales_count > 0))}</section>}
      <div className="promo"><h2>{promoTitle}</h2><p>{promoText}</p></div>
      {products.some((p) => p.is_featured) && <section><h2>Peças selecionadas</h2><p className="sub">Escolhidas a dedo pela loja</p>{grid(products.filter((p) => p.is_featured).slice(0, 8))}</section>}
      <section id="colecao"><h2>Coleção completa</h2><p className="sub">{list.length} peça(s)</p>
        <div className="bar">
          <input type="search" placeholder="Pesquisar peça" value={q} onChange={(e) => setQ(e.target.value)} />
          <select value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Categoria</option>{categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}<option value="__novidades">Novidades</option></select>
          <select value={size} onChange={(e) => setSize(e.target.value)}><option value="">Tamanho</option>{sizes.map((s) => <option key={s}>{s}</option>)}</select>
          <select value={color} onChange={(e) => setColor(e.target.value)}><option value="">Cor</option>{colors.map((s) => <option key={s}>{s}</option>)}</select>
          <select value={price} onChange={(e) => setPrice(e.target.value)}><option value="">Preço</option><option value="0-150">Até R$ 150</option><option value="150-250">R$ 150 a 250</option><option value="250-99999">Acima de R$ 250</option></select>
          <select value={onlyStock} onChange={(e) => setOnlyStock(e.target.value)}><option value="">Disponibilidade</option><option value="1">Em estoque</option></select>
          <select value={sort} onChange={(e) => setSort(e.target.value)}><option value="n">Mais recentes</option><option value="a">Menor preço</option><option value="d">Maior preço</option><option value="p">Mais populares</option></select>
          <button className={"btn " + (onlyFav ? "" : "o")} onClick={() => setOnlyFav(!onlyFav)}>♥ Favoritos</button>
        </div>
        {grid(list, products.length ? "Nenhuma peça encontrada." : "Em breve novas peças por aqui.")}</section>
      <section id="sobre" style={{ textAlign: "center", maxWidth: 640 }}><h2>A loja</h2>
        <p className="sub">Moda feminina com elegância no dia a dia: vestidos longos e curtos, conjuntos, looks casuais e peças para ocasiões especiais.</p>
        {instagram && <a className="btn o" target="_blank" rel="noopener" href={"https://www.instagram.com/" + instagram.replace("@", "")}>Siga no Instagram</a>}</section>
    </>
  );
}
