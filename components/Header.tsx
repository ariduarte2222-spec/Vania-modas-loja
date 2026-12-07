"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useBag } from "./BagProvider";
import { useFilters } from "./FiltersProvider";

export default function Header() {
  const { count, openBag } = useBag();
  const { f, set, reset, active, categories, opts, menu, setMenu } = useFilters();
  const path = usePathname();
  const router = useRouter();
  useEffect(() => { document.body.style.overflow = menu ? "hidden" : ""; }, [menu]);
  if (path.startsWith("/admin")) return null;

  function go() {
    setMenu(false);
    router.push("/#colecao");
    setTimeout(() => document.getElementById("colecao")?.scrollIntoView({ behavior: "smooth" }), 200);
  }
  const pick = (cat: string) => { set({ cat }); go(); };

  return (
    <>
      <header>
        <button className="ic" onClick={() => setMenu(true)} aria-label="Menu: categorias e filtros" style={{ fontSize: 24 }}>⋯{active > 0 && <i>{active}</i>}</button>
        <Link className="logo" href="/">VÂNIA <b>MODAS</b></Link>
        <nav><Link href="/#colecao">Coleção</Link><Link href="/#novidades">Novidades</Link><Link href="/#sobre">A loja</Link></nav>
        <button className="ic" onClick={() => openBag(1)} aria-label="Sacola">👜<i>{count}</i></button>
      </header>
      {menu && (
        <div className="ov on" id="menu" onClick={(e) => { if (e.target === e.currentTarget) setMenu(false); }}>
          <div className="sheet" role="dialog" aria-label="Categorias e filtros">
            <button className="x" onClick={() => setMenu(false)} aria-label="Fechar">×</button>
            <h2>Explorar</h2>
            <h3 className="mh">Buscar</h3>
            <input type="search" placeholder="Pesquisar peça" value={f.q} onChange={(e) => set({ q: e.target.value })} onKeyDown={(e) => { if (e.key === "Enter") go(); }} />
            <h3 className="mh">Categorias</h3>
            <div className="chips">
              <button className={"chip" + (!f.cat ? " on" : "")} onClick={() => pick("")}>Todas</button>
              {categories.map((c) => <button key={c.id} className={"chip" + (f.cat === c.slug ? " on" : "")} onClick={() => pick(c.slug)}>{c.name}</button>)}
              <button className={"chip" + (f.cat === "__novidades" ? " on" : "")} onClick={() => pick("__novidades")}>Novidades</button>
            </div>
            {opts && (
              <>
                <h3 className="mh">Filtros</h3>
                <select value={f.size} onChange={(e) => set({ size: e.target.value })}><option value="">Tamanho</option>{opts.sizes.map((s) => <option key={s}>{s}</option>)}</select>
                <select value={f.color} onChange={(e) => set({ color: e.target.value })} style={{ marginTop: 8 }}><option value="">Cor</option>{opts.colors.map((s) => <option key={s}>{s}</option>)}</select>
                <select value={f.price} onChange={(e) => set({ price: e.target.value })} style={{ marginTop: 8 }}><option value="">Preço</option><option value="0-150">Até R$ 150</option><option value="150-250">R$ 150 a 250</option><option value="250-99999">Acima de R$ 250</option></select>
                <select value={f.onlyStock} onChange={(e) => set({ onlyStock: e.target.value })} style={{ marginTop: 8 }}><option value="">Disponibilidade</option><option value="1">Em estoque</option></select>
                <h3 className="mh">Ordenar</h3>
                <select value={f.sort} onChange={(e) => set({ sort: e.target.value })}><option value="n">Mais recentes</option><option value="a">Menor preço</option><option value="d">Maior preço</option><option value="p">Mais populares</option></select>
                <label className="chk" style={{ marginTop: 12 }}><input type="checkbox" checked={f.onlyFav} onChange={(e) => set({ onlyFav: e.target.checked })} /> Mostrar só favoritos ♥</label>
              </>
            )}
            <div className="row" style={{ marginTop: 18 }}>
              <button className="btn" onClick={go}>Ver peças</button>
              {active > 0 && <button className="btn o" onClick={reset}>Limpar filtros</button>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
