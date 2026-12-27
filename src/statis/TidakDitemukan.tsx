"use client";
import { useEffect } from "react";
import Taut from "@/components/Taut";
import { alamatPenuh, keStatis } from "@/lib/jalur";
import { AWALAN } from "@/lib/target";

/**
 * Halaman tidak ditemukan untuk demo statis (juga menjadi 404.html). Bila alamatnya berbentuk rute
 * aplikasi server, mis. /paket/<id>, pengunjung dialihkan ke halaman statis padanannya.
 */
export function TidakDitemukan() {
  useEffect(() => {
    const { pathname, search } = window.location;
    if (AWALAN && !pathname.startsWith(AWALAN)) return;
    const logis = pathname.slice(AWALAN.length).replace(/\/+$/, "") || "/";
    const tujuan = keStatis(`${logis}${search}`);
    if (tujuan !== `${logis}${search}`) window.location.replace(alamatPenuh(`${logis}${search}`));
  }, []);
  return (
    <div className="wadah py-20 text-center">
      <p className="eyebrow">Halaman tidak ditemukan</p>
      <h1 className="mt-2 text-3xl">Jalan ini tidak menuju kebun mana pun</h1>
      <p className="mx-auto mt-3 max-w-md text-lumut">
        Alamat yang Anda buka tidak ada, atau datanya sudah hilang karena data contoh dimulai ulang. Mulai lagi dari beranda.
      </p>
      <Taut href="/" className="tombol tombol-utama mt-6">
        Ke beranda
      </Taut>
    </div>
  );
}
