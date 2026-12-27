"use client";
import { useEffect, useState } from "react";
import { KepalaTampil } from "@/components/KepalaTampil";
import type { User } from "@/lib/types";
import { penggunaKini, PERISTIWA_SESI } from "./backend";

/** Kepala halaman demo statis: pengguna dibaca dari sesi demo di peramban. */
export function KepalaStatis() {
  const [keadaan, setKeadaan] = useState<{ user: User | null } | null>(null);
  useEffect(() => {
    const baca = () => setKeadaan({ user: penggunaKini() });
    baca();
    window.addEventListener(PERISTIWA_SESI, baca);
    return () => window.removeEventListener(PERISTIWA_SESI, baca);
  }, []);
  return <KepalaTampil user={keadaan?.user ?? null} memuat={keadaan === null} />;
}
