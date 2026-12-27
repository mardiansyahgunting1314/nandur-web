"use client";
import Link from "@/components/Taut";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { rapikan } from "@/lib/jalur";
import { kirimKe, usePindahSesi } from "@/lib/klien";
import { label } from "@/lib/labels";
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

/** Hanya untuk akun demo (user.demo). Menukar sesi ke akun contoh peran lain lewat server. */
export function GantiPeran({ peranKini }: { peranKini: Role }) {
  const [sibuk, setSibuk] = useState<Role | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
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
  return (
    <div className="bg-kunyit-500 text-daun-900">
      <div className="wadah flex flex-wrap items-center gap-x-3 gap-y-1 py-1.5 text-xs">
        {/* Pada demo statis, pita "Ini demo" di atasnya sudah mengatakan hal yang sama. */}
        {STATIS ? null : <span className="font-semibold">Mode demo · data fiktif</span>}
        <div role="group" aria-label="Ganti peran" className="flex flex-wrap items-center gap-1">
          <span className="mr-1">Ganti peran:</span>
          {URUTAN.map((r) => (
            <button
              key={r}
              type="button"
              aria-pressed={r === peranKini}
              disabled={sibuk !== null || r === peranKini}
              onClick={() => ganti(r)}
              className={`min-h-8 rounded-md border px-2.5 font-semibold ${
                r === peranKini ? "border-daun-900 bg-daun-900 text-putih" : "border-daun-900/60 hover:bg-daun-900/10"
              } disabled:cursor-default`}
            >
              {sibuk === r ? "Mengganti…" : label("role", r)}
            </button>
          ))}
        </div>
        {galat ? (
          <span role="alert" className="font-semibold">
            Gagal mengganti peran: {galat}
          </span>
        ) : null}
      </div>
    </div>
  );
}
