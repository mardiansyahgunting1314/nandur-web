"use client";
import Link from "@/components/Taut";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { rapikan } from "@/lib/jalur";
import { kirimKe, usePindahSesi } from "@/lib/klien";
import { label } from "@/lib/labels";
import { DialogKonfirmasi } from "./DialogKonfirmasi";
import { STATIS } from "@/lib/target";
import type { Role } from "@/lib/types";

export function TautanNav({ href, persis, children }: { href: string; persis?: boolean; children: ReactNode }) {
  const jalur = rapikan(usePathname());
  const aktif = persis ? jalur === href : jalur === href || jalur.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={aktif ? "page" : undefined}
      className={`inline-flex min-h-11 items-center rounded-md px-3 text-sm font-semibold ${
        aktif ? "bg-putih/15 text-putih underline decoration-kunyit-500 decoration-2 underline-offset-8" : "text-daun-100 hover:bg-putih/10 hover:text-putih"
      }`}
    >
      {children}
    </Link>
  );
}

export function TombolKeluar() {
  const [sibuk, setSibuk] = useState(false);
  const pindah = usePindahSesi();
  return (
    <button
      type="button"
      className="tombol border-putih/70 text-putih hover:bg-putih/10"
      disabled={sibuk}
      onClick={async () => {
        setSibuk(true);
        await kirimKe("/api/sesi/keluar");
        pindah("/");
        setSibuk(false);
      }}
    >
      {sibuk ? "Keluar…" : "Keluar"}
    </button>
  );
}

const URUTAN: Role[] = ["INVESTOR", "FARMER", "BUYER", "ADMIN"];

/**
 * Satu pita tipis untuk mode demo: tanda "Demo", ganti peran (akun demo), mulai ulang (demo statis), dan Debug.
 * Pada layar sempit pita digulir ke samping, tidak menumpuk.
 */
export function PitaDemo({ peranKini }: { peranKini: Role | null }) {
  const [sibuk, setSibuk] = useState<Role | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [tanya, setTanya] = useState(false);
  const pindah = usePindahSesi();
  async function ganti(role: Role) {
    setSibuk(role);
    setGalat(null);
    const r = await kirimKe<{ tujuan: string }>("/api/sesi/ganti-peran", { body: { role } });
    if (r.ok) {
      pindah(r.data.tujuan);
      if (STATIS) setSibuk(null);
    } else {
      setGalat(r.pesan);
      setSibuk(null);
    }
  }
  const pil = "inline-flex min-h-8 items-center rounded-full border px-3 font-semibold";
  return (
    <div className="border-b border-putih/70 bg-kunyit-100 text-daun-900">
      <div className="wadah relative flex items-center gap-2 overflow-x-auto whitespace-nowrap py-1 text-xs" role="region" aria-label="Mode demo" tabIndex={-1}>
        <span className="rounded-full bg-kunyit-500 px-2.5 py-1 font-bold">Demo</span>
        <span className="mr-1">{STATIS ? "Data contoh di peramban ini, hanya Anda yang melihat." : "Data fiktif."}</span>
        {peranKini ? (
          <div role="group" aria-label="Ganti peran" className="flex items-center gap-1">
            <span className="sr-only sm:not-sr-only sm:mr-1">Peran:</span>
            {URUTAN.map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={r === peranKini}
                disabled={sibuk !== null || r === peranKini}
                onClick={() => ganti(r)}
                className={`${pil} ${r === peranKini ? "border-daun-900 bg-daun-900 text-putih" : "border-daun-900/50 hover:bg-daun-900/10"} disabled:cursor-default`}
              >
                {sibuk === r ? "Mengganti…" : label("role", r)}
              </button>
            ))}
          </div>
        ) : null}
        <span className="ml-auto flex items-center gap-1 pl-2">
          {STATIS ? (
            <button type="button" className={`${pil} border-transparent underline underline-offset-2 hover:bg-daun-900/10`} onClick={() => setTanya(true)}>
              Mulai ulang demo
            </button>
          ) : null}
          <Link href="/debug" className={`${pil} border-transparent underline underline-offset-2 hover:bg-daun-900/10`}>
            Debug
          </Link>
        </span>
        {galat ? (
          <span role="alert" className="font-semibold">
            Gagal mengganti peran: {galat}
          </span>
        ) : null}
      </div>
      {STATIS ? (
        <DialogKonfirmasi
          buka={tanya}
          judul="Mulai ulang demo?"
          teksYa="Ya, mulai ulang"
          onTutup={() => setTanya(false)}
          onYa={async () => {
            await kirimKe("/api/sesi/mulai-ulang");
            setTanya(false);
            pindah("/");
          }}
        >
          <p>
            Demo ini berjalan di peramban Anda dengan data contoh; tidak ada orang lain yang melihat perubahan Anda dan tidak ada uang yang berpindah.
          </p>
          <p>
            Bila dimulai ulang, semua yang Anda lakukan (akun, investasi, laporan, pesanan) dihapus dari peramban ini, lalu data contoh kembali seperti semula.
          </p>
        </DialogKonfirmasi>
      ) : null}
    </div>
  );
}
