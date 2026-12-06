"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { slugify } from "@/lib/format";

type V = { id: string; size: string; color: string; color_hex: string; stock: number };
type Img = { url: string; path: string; is_main: boolean };

async function resize(file: File): Promise<Blob> {
  try {
    const url = URL.createObjectURL(file);
    const img: HTMLImageElement = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const max = 1600; const sc = Math.min(1, max / Math.max(img.width, img.height));
    const c = document.createElement("canvas"); c.width = Math.round(img.width * sc); c.height = Math.round(img.height * sc);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    const blob: Blob | null = await new Promise((r) => c.toBlob(r, "image/jpeg", 0.85));
    return blob || file;
  } catch { return file; }
}

export default function ProductForm({ product, categories }: { product?: any; categories: any[] }) {
  const router = useRouter();
  const isNew = !product;
  const [id] = useState<string>(product?.id || crypto.randomUUID());
  const [f, setF] = useState({
    name: product?.name || "", description: product?.description || "", category_id: product?.category_id || "",
    price: product ? String(product.price) : "", promo_price: product?.promo_price != null ? String(product.promo_price) : "",
    is_new: !!product?.is_new, is_featured: !!product?.is_featured, active: product ? !!product.active : true
  });
  const [vars, setVars] = useState<V[]>((product?.product_variants || []).map((v: any) => ({ id: v.id, size: v.size, color: v.color, color_hex: v.color_hex, stock: v.stock })));
  const [removedVars, setRemovedVars] = useState<string[]>([]);
  const [imgs, setImgs] = useState<Img[]>([...(product?.product_images || [])].sort((a: any, b: any) => (b.is_main ? 1 : 0) - (a.is_main ? 1 : 0) || a.position - b.position).map((i: any) => ({ url: i.url, path: i.path, is_main: i.is_main })));
  const [removedPaths, setRemovedPaths] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ t: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const set = (k: string, v: any) => setF((s) => ({ ...s, [k]: v }));

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true); setMsg({ t: "Enviando fotos...", ok: true });
    const sb = createClient(); const added: Img[] = [];
    for (const file of Array.from(files)) {
      const blob = await resize(file);
      const path = `products/${id}/${crypto.randomUUID()}.jpg`;
      const { error } = await sb.storage.from("product-images").upload(path, blob, { contentType: "image/jpeg", upsert: false });
      if (error) { setMsg({ t: "Erro ao enviar foto: " + error.message, ok: false }); setBusy(false); return; }
      added.push({ url: sb.storage.from("product-images").getPublicUrl(path).data.publicUrl, path, is_main: false });
    }
    setImgs((l) => { const n = [...l, ...added]; if (!n.some((i) => i.is_main) && n.length) n[0].is_main = true; return n; });
    setMsg({ t: "Fotos enviadas. Lembre de salvar o produto.", ok: true }); setBusy(false);
    if (fileRef.current) fileRef.current.value = "";
  }
  const setMain = (k: number) => setImgs((l) => l.map((i, x) => ({ ...i, is_main: x === k })));
  const removeImg = (k: number) => setImgs((l) => { setRemovedPaths((r) => [...r, l[k].path]); const n = l.filter((_, x) => x !== k); if (n.length && !n.some((i) => i.is_main)) n[0].is_main = true; return n; });
  const addVar = () => setVars((l) => [...l, { id: crypto.randomUUID(), size: "", color: "", color_hex: "#c77c8c", stock: 0 }]);
  const updVar = (k: number, p: Partial<V>) => setVars((l) => l.map((v, x) => x === k ? { ...v, ...p } : v));
  const delVar = (k: number) => setVars((l) => { if (product?.product_variants?.some((v: any) => v.id === l[k].id)) setRemovedVars((r) => [...r, l[k].id]); return l.filter((_, x) => x !== k); });

  async function save() {
    setMsg(null);
    const price = Number(String(f.price).replace(",", "."));
    const promo = f.promo_price.trim() === "" ? null : Number(String(f.promo_price).replace(",", "."));
    if (f.name.trim().length < 2) return setMsg({ t: "Informe o nome do produto.", ok: false });
    if (!(price >= 0) || f.price.trim() === "") return setMsg({ t: "Informe um preço válido.", ok: false });
    if (promo !== null && (!(promo >= 0) || promo >= price)) return setMsg({ t: "O preço promocional deve ser menor que o preço.", ok: false });
    if (vars.some((v) => !v.size.trim() || !v.color.trim())) return setMsg({ t: "Preencha tamanho e cor de todas as variações.", ok: false });
    const keys = vars.map((v) => v.size.trim().toLowerCase() + "|" + v.color.trim().toLowerCase());
    if (new Set(keys).size !== keys.length) return setMsg({ t: "Há variações repetidas (mesmo tamanho e cor).", ok: false });
    setBusy(true); const sb = createClient();
    const row: any = { id, name: f.name.trim(), description: f.description.trim(), price, promo_price: promo, category_id: f.category_id || null, is_new: f.is_new, is_featured: f.is_featured, active: f.active };
    if (isNew) row.slug = slugify(f.name) + "-" + id.slice(0, 6);
    const r1 = isNew ? await sb.from("products").insert(row) : await sb.from("products").update(row).eq("id", id);
    if (r1.error) { setBusy(false); return setMsg({ t: "Erro ao salvar: " + r1.error.message, ok: false }); }
    if (removedVars.length) await sb.from("product_variants").delete().in("id", removedVars);
    if (vars.length) {
      const r2 = await sb.from("product_variants").upsert(vars.map((v) => ({ id: v.id, product_id: id, size: v.size.trim(), color: v.color.trim(), color_hex: v.color_hex, stock: Math.max(0, Math.floor(Number(v.stock) || 0)) })), { onConflict: "id" });
      if (r2.error) { setBusy(false); return setMsg({ t: "Erro nas variações: " + r2.error.message, ok: false }); }
    }
    await sb.from("product_images").delete().eq("product_id", id);
    if (imgs.length) {
      const r3 = await sb.from("product_images").insert(imgs.map((i, k) => ({ product_id: id, url: i.url, path: i.path, position: k, is_main: i.is_main })));
      if (r3.error) { setBusy(false); return setMsg({ t: "Erro nas fotos: " + r3.error.message, ok: false }); }
    }
    if (removedPaths.length) await sb.storage.from("product-images").remove(removedPaths);
    setBusy(false); router.push("/admin/produtos"); router.refresh();
  }

  return (
    <div>
      <h1>{isNew ? "Novo produto" : "Editar produto"}</h1>
      <div className="box">
        <label>Nome</label><input value={f.name} onChange={(e) => set("name", e.target.value)} maxLength={120} />
        <label>Descrição</label><textarea rows={4} value={f.description} onChange={(e) => set("description", e.target.value)} />
        <label>Categoria</label>
        <select value={f.category_id} onChange={(e) => set("category_id", e.target.value)}><option value="">Sem categoria</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <div className="grid2 c2">
          <div><label>Preço (R$)</label><input inputMode="decimal" value={f.price} onChange={(e) => set("price", e.target.value)} placeholder="199,90" /></div>
          <div><label>Preço promocional (opcional)</label><input inputMode="decimal" value={f.promo_price} onChange={(e) => set("promo_price", e.target.value)} placeholder="149,90" /></div>
        </div>
        <label className="chk"><input type="checkbox" checked={f.active} onChange={(e) => set("active", e.target.checked)} /> Produto disponível na loja</label>
        <label className="chk"><input type="checkbox" checked={f.is_new} onChange={(e) => set("is_new", e.target.checked)} /> Novidade</label>
        <label className="chk"><input type="checkbox" checked={f.is_featured} onChange={(e) => set("is_featured", e.target.checked)} /> Destaque na página inicial</label>
      </div>
      <div className="box"><h2>Fotos</h2>
        <input ref={fileRef} type="file" accept="image/*" multiple onChange={(e) => upload(e.target.files)} />
        <div className="imgs" style={{ marginTop: 10 }}>
          {imgs.map((i, k) => (
            <div key={i.path} className={i.is_main ? "star" : ""}><img src={i.url} alt="" />
              <div className="b"><button type="button" onClick={() => setMain(k)}>{i.is_main ? "Principal" : "Tornar principal"}</button><button type="button" onClick={() => removeImg(k)}>Remover</button></div></div>
          ))}
        </div>
        {!imgs.length && <p style={{ color: "var(--mut)" }}>Toque em “Escolher arquivos” para tirar uma foto ou escolher da galeria.</p>}
      </div>
      <div className="box"><h2>Tamanhos, cores e estoque</h2>
        {vars.map((v, k) => (
          <div className="vr" key={v.id}>
            <input placeholder="Tamanho (P, M, 38...)" value={v.size} onChange={(e) => updVar(k, { size: e.target.value })} />
            <input placeholder="Cor (Preto, Rosé...)" value={v.color} onChange={(e) => updVar(k, { color: e.target.value })} />
            <input type="color" value={v.color_hex} onChange={(e) => updVar(k, { color_hex: e.target.value })} aria-label="Cor" style={{ padding: 2, height: 42 }} />
            <input type="number" min={0} inputMode="numeric" value={v.stock} onChange={(e) => updVar(k, { stock: Number(e.target.value) })} aria-label="Estoque" />
            <button type="button" className="btn o sm" onClick={() => delVar(k)}>Remover</button>
          </div>
        ))}
        <p><button type="button" className="btn o" onClick={addVar}>+ Adicionar variação</button></p>
        <p style={{ fontSize: 12, color: "var(--mut)" }}>Cada linha é uma combinação de tamanho e cor com seu próprio estoque. Estoque 0 = indisponível.</p>
      </div>
      {msg && <div className={"msg " + (msg.ok ? "ok" : "err")}>{msg.t}</div>}
      <div className="row"><button className="btn" disabled={busy} onClick={save}>{busy ? "Aguarde..." : "Salvar produto"}</button><button className="btn o" disabled={busy} onClick={() => router.push("/admin/produtos")}>Cancelar</button></div>
    </div>
  );
}
