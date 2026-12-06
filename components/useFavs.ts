"use client";
import { useEffect, useState } from "react";
export function useFavs() {
  const [favs, setFavs] = useState<string[]>([]);
  useEffect(() => { try { setFavs(JSON.parse(localStorage.getItem("vm_fav") || "[]")); } catch {} }, []);
  const toggle = (id: string) => setFavs((f) => {
    const n = f.includes(id) ? f.filter((x) => x !== id) : [...f, id];
    try { localStorage.setItem("vm_fav", JSON.stringify(n)); } catch {}
    return n;
  });
  return { favs, toggle };
}
