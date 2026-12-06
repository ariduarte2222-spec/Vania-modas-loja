import Link from "next/link";
export default function NotFound() {
  return <div className="cfg"><h1>Página não encontrada</h1><p>Essa peça pode ter saído da coleção.</p><Link className="btn" href="/">Voltar à loja</Link></div>;
}
