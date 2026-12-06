"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useBag } from "./BagProvider";
export default function Header() {
  const { count, openBag } = useBag();
  if (usePathname().startsWith("/admin")) return null;
  return (
    <header>
      <Link className="logo" href="/">VÂNIA <b>MODAS</b></Link>
      <nav><Link href="/#colecao">Coleção</Link><Link href="/#novidades">Novidades</Link><Link href="/#sobre">A loja</Link></nav>
      <Link className="ic" href="/#colecao" aria-label="Pesquisar">⌕</Link>
      <button className="ic" onClick={() => openBag(1)} aria-label="Sacola">👜<i>{count}</i></button>
    </header>
  );
}
