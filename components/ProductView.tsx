"use client";
import { useState } from "react";
import Link from "next/link";
import { Product } from "@/lib/types";
import { brl, unit } from "@/lib/format";
import { useBag } from "./BagProvider";
import ProductCard from "./ProductCard";

export default function ProductView({ p, related }: { p: Product; related: Product[] }) {
  const { add, openBag, toast } = useBag();
  const [i, setI] = useState(0); const [zoom, setZoom] = useState(false);
  const [size, setSize] = useState(""); const [color, setColor] = useState(""); const [qty, setQty] = useState(1);
  const sizes = Array.from(new Set(p.variants.map((v) => v.size)));
  const colors = Array.from(new Map(p.variants.map((v) => [v.color, v.color_hex])).entries());
  const has = (s: string, c: string) => p.variants.some((v) => v.size === s && v.color === c && v.stock > 0);
  const variant = p.variants.find((v) => v.size === size && v.color === color);
  const stock = variant?.stock ?? 0;
  const available = p.variants.some((v) => v.stock > 0);
  function line() {
    if (!size || !color) { toast("Selecione tamanho e cor"); return false; }
    if (!variant || variant.stock < 1) { toast("Combinação indisponível"); return false; }
    add({ variantId: variant.id, slug: p.slug, name: p.name, image: p.images[0] || "", size, color, price: unit(p), qty, max: variant.stock });
    return true;
  }
  const imgs = p.images.length ? p.images : [""];
  return (
    <div className="pg">
      <div className="crumb"><Link href="/">Início</Link> / <Link href="/#colecao">Coleção</Link> / {p.name}</div>
      <div className="pdg">
        <div>
          <div className={"main " + (zoom ? "z" : "")} onClick={() => setZoom(!zoom)}>{imgs[i] ? <img src={imgs[i]} alt={p.name} /> : <span style={{ display: "grid", placeItems: "center", height: "100%" }}>VM</span>}</div>
          {imgs.length > 1 && <div className="th">{imgs.map((u, k) => <button key={k} className={k === i ? "on" : ""} onClick={() => setI(k)} aria-label={`Foto ${k + 1}`}><img src={u} alt="" /></button>)}</div>}
        </div>
        <div>
          <h1 style={{ fontSize: 34 }}>{p.name}</h1>
          <p className="pr" style={{ fontSize: 22 }}>{p.promo_price != null ? <><s>{brl(p.price)}</s> <b>{brl(p.promo_price)}</b></> : brl(p.price)}</p>
          {p.description && <p style={{ color: "var(--mut)", whiteSpace: "pre-line" }}>{p.description}</p>}
          <label>Tamanho</label>
          <div className="opt">{sizes.map((s) => <button key={s} className={size === s ? "on" : ""} disabled={!p.variants.some((v) => v.size === s && v.stock > 0)} onClick={() => { setSize(s); if (color && !has(s, color)) setColor(""); setQty(1); }}>{s}</button>)}</div>
          <label>Cor {color && "· " + color}</label>
          <div className="opt">{colors.map(([c, hex]) => <button key={c} className={"sw " + (color === c ? "on" : "")} style={{ background: hex }} aria-label={c} disabled={!p.variants.some((v) => v.color === c && v.stock > 0 && (!size || v.size === size))} onClick={() => { setColor(c); setQty(1); }} />)}</div>
          <label>Quantidade</label>
          <div className="q"><button onClick={() => setQty(Math.max(1, qty - 1))}>−</button><span>{qty}</span><button onClick={() => setQty(Math.min(Math.max(stock, 1), 10, qty + 1))}>+</button></div>
          <p style={{ color: available ? "var(--mut)" : "var(--rose)" }}>{!available ? "Indisponível no momento" : variant ? (stock <= 3 ? `Restam ${stock} unidade(s)` : "Disponível em estoque") : "Disponível em estoque"}</p>
          <div className="row">
            <button className="btn" disabled={!available} onClick={() => { if (line()) toast("Adicionado à sacola"); }}>Adicionar à sacola</button>
            <button className="btn o" disabled={!available} onClick={() => { if (line()) openBag(2); }}>Comprar pelo WhatsApp</button>
          </div>
        </div>
      </div>
      {related.length > 0 && <><h2 style={{ fontSize: 28, margin: "30px 0 12px" }}>Você também pode gostar</h2><div className="grid">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div></>}
    </div>
  );
}
