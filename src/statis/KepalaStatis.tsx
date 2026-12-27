"use client";
import { useEffect, useState } from "react";
import { DialogKonfirmasi } from "@/components/DialogKonfirmasi";
import { KepalaTampil } from "@/components/KepalaTampil";
import { usePindahSesi } from "@/lib/klien";
import type { User } from "@/lib/types";
import { mulaiUlang, penggunaKini, penyimpananAktif, PERISTIWA_SESI } from "./backend";

/** Pita tetap di atas demo statis: menjelaskan bahwa ini demo di peramban, dan tombol untuk mengulang dari awal. */
function PitaDemo({ tersimpan }: { tersimpan: boolean }) {
  const [buka, setBuka] = useState(false);
  const pindah = usePindahSesi();
  return (
    <div className="border-b border-garis bg-kunyit-100 text-tinta">
      <div className="wadah py-2 text-xs sm:text-sm">
        <p>
          <strong>Ini demo.</strong> Semuanya berjalan di peramban ini dengan data contoh. Tidak ada orang lain yang
          melihat perubahan Anda, dan tidak ada uang yang berpindah.
          {tersimpan ? null : " Peramban ini tidak mengizinkan penyimpanan, jadi demo kembali ke awal saat halaman dimuat ulang."}{" "}
          <button type="button" className="tautan -my-2 inline-flex min-h-9 items-center font-semibold" onClick={() => setBuka(true)}>
            Mulai ulang demo
          </button>
        </p>
      </div>
      <DialogKonfirmasi
        buka={buka}
        judul="Mulai ulang demo?"
        teksYa="Ya, mulai ulang"
        onTutup={() => setBuka(false)}
        onYa={() => {
          mulaiUlang();
          setBuka(false);
          pindah("/");
        }}
      >
        <p>
          Semua yang Anda lakukan di demo ini (investasi, laporan, pesanan) dihapus dari peramban ini, lalu data contoh
          kembali seperti semula. Anda juga akan keluar dari akun demo.
        </p>
      </DialogKonfirmasi>
    </div>
  );
}

export function KepalaStatis() {
  const [keadaan, setKeadaan] = useState<{ user: User | null; tersimpan: boolean } | null>(null);
  useEffect(() => {
    const baca = () => setKeadaan({ user: penggunaKini(), tersimpan: penyimpananAktif() });
    baca();
    window.addEventListener(PERISTIWA_SESI, baca);
    return () => window.removeEventListener(PERISTIWA_SESI, baca);
  }, []);
  return (
    <>
      <PitaDemo tersimpan={keadaan?.tersimpan ?? true} />
      <KepalaTampil user={keadaan?.user ?? null} memuat={keadaan === null} />
    </>
  );
}
