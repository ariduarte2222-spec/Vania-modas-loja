"use client";
import { createContext, useContext, useState, ReactNode } from "react";
import { Category } from "@/lib/types";

export type Filters = { q: string; cat: string; size: string; color: string; price: string; onlyStock: string; sort: string; onlyFav: boolean };
export const EMPTY: Filters = { q: "", cat: "", size: "", color: "", price: "", onlyStock: "", sort: "n", onlyFav: false };
type Opts = { sizes: string[]; colors: string[] } | null;
type Ctx = { f: Filters; set: (p: Partial<Filters>) => void; reset: () => void; active: number; categories: Category[]; opts: Opts; setOpts: (o: Opts) => void; menu: boolean; setMenu: (b: boolean) => void };
const C = createContext<Ctx>(null as any);
export const useFilters = () => useContext(C);

export default function FiltersProvider({ categories, children }: { categories: Category[]; children: ReactNode }) {
  const [f, setF] = useState<Filters>(EMPTY);
  const [opts, setOpts] = useState<Opts>(null);
  const [menu, setMenu] = useState(false);
  const active = [f.q, f.cat, f.size, f.color, f.price, f.onlyStock].filter(Boolean).length + (f.onlyFav ? 1 : 0);
  return (
    <C.Provider value={{ f, set: (p) => setF((s) => ({ ...s, ...p })), reset: () => setF(EMPTY), active, categories, opts, setOpts, menu, setMenu }}>
      {children}
    </C.Provider>
  );
}
