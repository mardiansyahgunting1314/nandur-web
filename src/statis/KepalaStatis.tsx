"use client";
import { useEffect, useState } from "react";
import { KepalaTampil } from "@/components/KepalaTampil";
import type { User } from "@/lib/types";
import { penggunaKini, PERISTIWA_SEGAR, PERISTIWA_SESI } from "./backend";

/** Kepala halaman demo statis: pengguna dibaca dari sesi demo di peramban. */
export function KepalaStatis() {
  const [keadaan, setKeadaan] = useState<{ user: User | null } | null>(null);
  useEffect(() => {
    const baca = () => setKeadaan({ user: penggunaKini() });
    baca();
    // Sesi berubah (masuk, keluar, ganti peran) atau data disegarkan (nama dan foto profil diganti).
    window.addEventListener(PERISTIWA_SESI, baca);
    window.addEventListener(PERISTIWA_SEGAR, baca);
    return () => {
      window.removeEventListener(PERISTIWA_SESI, baca);
      window.removeEventListener(PERISTIWA_SEGAR, baca);
    };
  }, []);
  return <KepalaTampil user={keadaan?.user ?? null} memuat={keadaan === null} />;
}
