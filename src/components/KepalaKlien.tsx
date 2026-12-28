"use client";
import Link from "@/components/Taut";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { rapikan } from "@/lib/jalur";
import { kirimKe, usePindahSesi } from "@/lib/klien";
import { label } from "@/lib/labels";
import { Avatar } from "./Avatar";
import { DialogKonfirmasi } from "./DialogKonfirmasi";
import { STATIS } from "@/lib/target";
import type { Role, User } from "@/lib/types";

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

/** Tautan navigasi bagian akun: tanda aktif mengikuti alamat. */
export function TautanBagian({ href, children }: { href: string; children: ReactNode }) {
  const aktif = rapikan(usePathname()) === href;
  return (
    <Link
      href={href}
      aria-current={aktif ? "page" : undefined}
      className={`flex min-h-11 items-center rounded-[10px] px-3 text-sm font-semibold ${aktif ? "bg-daun-900 text-putih" : "text-daun-900 hover:bg-daun-100"}`}
    >
      {children}
    </Link>
  );
}

const URUTAN: Role[] = ["INVESTOR", "FARMER", "BUYER", "MONITOR", "ADMIN"];

/** Mengembalikan data contoh ke keadaan awal (hanya pada target statis), setelah konfirmasi. */
export function TombolMulaiUlang({ className, onSelesai }: { className?: string; onSelesai?: () => void }) {
  const [tanya, setTanya] = useState(false);
  const pindah = usePindahSesi();
  return (
    <>
      <button type="button" className={className} onClick={() => setTanya(true)}>
        Mulai ulang data contoh
      </button>
      <DialogKonfirmasi
        buka={tanya}
        judul="Mulai ulang data contoh?"
        teksYa="Ya, mulai ulang"
        onTutup={() => setTanya(false)}
        onYa={async () => {
          await kirimKe("/api/sesi/mulai-ulang");
          setTanya(false);
          onSelesai?.();
          pindah("/");
        }}
      >
        <p>Versi pratinjau ini menyimpan datanya di peramban Anda. Orang lain tidak melihat perubahan Anda.</p>
        <p>Bila dimulai ulang, semua yang Anda lakukan (akun, investasi, laporan, pesanan) dihapus dari peramban ini, lalu data contoh kembali seperti semula.</p>
      </DialogKonfirmasi>
    </>
  );
}

/**
 * Menu akun di kanan atas. Pola "disclosure": tombol dengan aria-expanded, isi berupa tautan dan tombol biasa,
 * sehingga Tab berjalan wajar. Esc dan klik di luar menutup; Esc mengembalikan fokus ke tombol.
 * `coba` menambah kelompok "Mode coba": ganti peran (akun contoh), mulai ulang (target statis), dan Debug.
 * `ringkas` menyembunyikan nama di samping foto, supaya menu yang panjang tetap satu baris.
 */
export function MenuAkun({ user, coba, ringkas = false }: { user: User; coba: boolean; ringkas?: boolean }) {
  const [buka, setBuka] = useState(false);
  const [sibuk, setSibuk] = useState<Role | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [keluar, setKeluar] = useState(false);
  const bungkus = useRef<HTMLDivElement>(null);
  const tombol = useRef<HTMLButtonElement>(null);
  const idPanel = useId();
  const pindah = usePindahSesi();
  const jalur = usePathname();
  const [jalurBuka, setJalurBuka] = useState(jalur);
  if (buka && jalur !== jalurBuka) setBuka(false);

  useEffect(() => {
    if (!buka) return;
    const luar = (e: PointerEvent) => {
      if (bungkus.current && e.target instanceof Node && !bungkus.current.contains(e.target)) setBuka(false);
    };
    const tekan = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      setBuka(false);
      tombol.current?.focus();
    };
    document.addEventListener("pointerdown", luar);
    document.addEventListener("keydown", tekan);
    return () => {
      document.removeEventListener("pointerdown", luar);
      document.removeEventListener("keydown", tekan);
    };
  }, [buka]);

  async function ganti(role: Role) {
    setSibuk(role);
    setGalat(null);
    const r = await kirimKe<{ tujuan: string }>("/api/sesi/ganti-peran", { body: { role } });
    if (r.ok) {
      setBuka(false);
      pindah(r.data.tujuan);
      if (STATIS) setSibuk(null);
    } else {
      setGalat(r.pesan);
      setSibuk(null);
    }
  }

  const butir = "flex min-h-11 w-full items-center rounded-[10px] px-3 text-left text-sm font-semibold text-daun-900 hover:bg-daun-100";
  return (
    <div ref={bungkus} className="sm:relative">
      <button
        ref={tombol}
        type="button"
        aria-expanded={buka}
        aria-controls={idPanel}
        aria-label={`Menu akun: ${user.name}, ${label("role", user.role)}`}
        onClick={() => {
          setJalurBuka(jalur);
          setBuka((b) => !b);
        }}
        className="flex min-h-11 items-center gap-2 rounded-full py-1 pl-1 pr-2 text-left hover:bg-putih/10 sm:pr-3"
      >
        <Avatar nama={user.name} url={user.avatarUrl} />
        <span aria-hidden className={`hidden max-w-[11rem] text-xs leading-tight ${ringkas ? "" : "sm:block"}`}>
          <span className="block truncate font-semibold">{user.name}</span>
          <span className="block truncate text-daun-100">{label("role", user.role)}</span>
        </span>
        <svg aria-hidden viewBox="0 0 12 12" className={`h-3 w-3 flex-none transition-transform ${buka ? "rotate-180" : ""}`}>
          <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <div
        id={idPanel}
        hidden={!buka}
        className="absolute inset-x-2 top-[3.75rem] z-50 rounded-[18px] border border-garis bg-putih p-2 text-tinta shadow-[var(--kaca-bayang)] sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-72"
      >
        <p className="truncate px-3 pt-2 text-sm font-semibold text-daun-900">{user.name}</p>
        <p className="px-3 pb-2 text-xs text-lumut">{label("role", user.role)}</p>
        <Link href="/akun" className={butir}>
          Profil
        </Link>
        <Link href="/akun/keamanan" className={butir}>
          Keamanan
        </Link>
        <Link href="/akun/notifikasi" className={butir}>
          Notifikasi
        </Link>
        {coba ? (
          <div className="mt-1 border-t border-garis pt-2">
            <p className="px-3 text-xs font-semibold text-lumut">Mode coba</p>
            {user.demo ? (
              <div role="group" aria-label="Ganti peran" className="flex flex-wrap gap-1.5 px-3 py-2">
                {URUTAN.map((r) => (
                  <button
                    key={r}
                    type="button"
                    aria-pressed={r === user.role}
                    disabled={sibuk !== null || r === user.role}
                    onClick={() => ganti(r)}
                    className={`inline-flex min-h-10 items-center rounded-full border px-3 text-xs font-semibold ${
                      r === user.role ? "border-daun-900 bg-daun-900 text-putih" : "border-lumut text-daun-900 hover:bg-daun-100"
                    } disabled:cursor-default`}
                  >
                    {sibuk === r ? "Mengganti…" : label("role", r)}
                  </button>
                ))}
              </div>
            ) : null}
            {galat ? (
              <p role="alert" className="px-3 pb-1 text-xs font-semibold text-bahaya">
                Gagal mengganti peran: {galat}
              </p>
            ) : null}
            {STATIS ? <TombolMulaiUlang className={butir} onSelesai={() => setBuka(false)} /> : null}
            <Link href="/debug" className={butir}>
              Diagnostik
            </Link>
          </div>
        ) : null}
        <div className="mt-1 border-t border-garis pt-1">
          <button
            type="button"
            className={butir}
            disabled={keluar}
            onClick={async () => {
              setKeluar(true);
              await kirimKe("/api/sesi/keluar");
              setBuka(false);
              pindah("/");
              setKeluar(false);
            }}
          >
            {keluar ? "Keluar…" : "Keluar"}
          </button>
        </div>
      </div>
    </div>
  );
}
