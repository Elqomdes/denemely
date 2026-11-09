"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

const PANEL_YOLLARI = ["/panel", "/panel/denemeler", "/panel/ogrenciler", "/panel/veliler"];

/** Menüde gezilmeden önce ana sayfaları sessizce ister; mevcut istekle yarışmasın diye gecikir. */
export function SayfalariHazirla() {
  const router = useRouter();

  useEffect(() => {
    const id = window.setTimeout(() => {
      for (const yol of PANEL_YOLLARI) router.prefetch(yol);
    }, 1500);
    return () => window.clearTimeout(id);
  }, [router]);

  return null;
}
