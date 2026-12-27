"use client";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState, type ReactNode } from "react";
import { Gagal, Rangka } from "@/components/Keadaan";
import { petaJalur, rapikan } from "@/lib/jalur";
import { Alih, TidakAda, type Hasil, type Konteks, type Layar, type Query } from "@/lib/konteks";
import { berandaPeran } from "@/lib/redirect";
import type { Meta, Role } from "@/lib/types";
import { panggil, penggunaKini, PERISTIWA_SEGAR, sesiHabis } from "./backend";
import { TidakDitemukan } from "./TidakDitemukan";

type Amplop<T> = { data?: T; meta?: Meta; error?: { code?: string; message?: string } };

function keHasil<T>(status: number, body: unknown): Hasil<T> {
  const b = body as Amplop<T> | undefined;
  if (status >= 200 && status < 300 && b && "data" in b) return { ok: true, data: b.data as T, meta: b.meta };
  return {
    ok: false,
    galat: {
      status,
      code: b?.error?.code ?? "TIDAK_DIKENAL",
      message: b?.error?.message ?? "Data contoh tidak bisa dibaca. Coba mulai ulang data contoh dari halaman Diagnostik.",
    },
  };
}

function buatKonteks(params: Record<string, string>, cari: Record<string, string>, jalurKini: string): Konteks {
  const alih = (ke: string): never => {
    throw new Alih(ke);
  };
  return {
    params,
    cari,
    statis: true,
    demo: true,
    async ambil<T>(jalur: string, query?: Query) {
      const r = panggil(jalur, { query });
      if (r.status === 401) {
        sesiHabis();
        alih(`/masuk?sebab=sesi-habis&next=${encodeURIComponent(jalurKini)}`);
      }
      return keHasil<T>(r.status, r.body);
    },
    async ambilPublik<T>(jalur: string, query?: Query) {
      let r = panggil(jalur, { query });
      if (r.status === 401) r = panggil(jalur, { query, denganSesi: false });
      return keHasil<T>(r.status, r.body);
    },
    async pengguna() {
      return penggunaKini();
    },
    async wajibPeran(...peran: Role[]) {
      const user = penggunaKini();
      if (!user) return alih(`/masuk?next=${encodeURIComponent(jalurKini)}`);
      if (!peran.includes(user.role)) return alih(berandaPeran(user.role));
      return user;
    },
    alih,
    tidakAda: () => {
      throw new TidakAda();
    },
  };
}

type Isi = { kunci: string; simpul: ReactNode };

function Dalam({ layar, param, judul }: { layar: Layar; param?: Record<string, string>; judul?: string }) {
  const sp = useSearchParams();
  const router = useRouter();
  const jalur = rapikan(usePathname());
  const teksCari = sp.toString();
  const [versi, setVersi] = useState(0);
  const [isi, setIsi] = useState<Isi | null>(null);
  const kunci = `${jalur}?${teksCari}`;

  useEffect(() => {
    const segar = () => setVersi((v) => v + 1);
    window.addEventListener(PERISTIWA_SEGAR, segar);
    return () => window.removeEventListener(PERISTIWA_SEGAR, segar);
  }, []);

  const masukan = useMemo(() => {
    const cari: Record<string, string> = {};
    new URLSearchParams(teksCari).forEach((v, k) => {
      if (!(k in cari)) cari[k] = v;
    });
    const params: Record<string, string> = {};
    let lengkap = true;
    for (const [nama, kunciCari] of Object.entries(param ?? {})) {
      if (cari[kunciCari]) params[nama] = cari[kunciCari];
      else lengkap = false;
    }
    return { cari, params, lengkap };
  }, [teksCari, param]);

  useEffect(() => {
    let batal = false;
    const pasang = (simpul: ReactNode) => {
      if (!batal) setIsi({ kunci, simpul });
    };
    (async () => {
      if (!masukan.lengkap) return pasang(<TidakDitemukan />);
      try {
        const k = buatKonteks(masukan.params, masukan.cari, teksCari ? `${jalur}?${teksCari}` : jalur);
        pasang(await layar(k));
      } catch (e) {
        if (batal) return;
        if (e instanceof Alih) router.replace(petaJalur(e.ke));
        else if (e instanceof TidakAda) pasang(<TidakDitemukan />);
        else {
          pasang(
            <div className="wadah py-10">
              <Gagal pesan="Halaman ini belum bisa ditampilkan. Coba muat ulang, atau mulai ulang data contoh dari halaman Diagnostik." />
            </div>,
          );
        }
      }
    })();
    return () => {
      batal = true;
    };
  }, [layar, masukan, jalur, teksCari, kunci, versi, router]);

  useEffect(() => {
    if (judul) document.title = `${judul} · NANDUR`;
  }, [judul]);

  // Saat alamat berganti, jangan tampilkan isi halaman sebelumnya.
  if (!isi || isi.kunci !== kunci) return <Memuat />;
  return <>{isi.simpul}</>;
}

function Memuat() {
  return (
    <div className="wadah py-10" aria-busy="true">
      <p className="sr-only" role="status">Sedang memuat…</p>
      <Rangka baris={4} />
    </div>
  );
}

/**
 * Menjalankan sebuah layar (src/layar) di peramban untuk build statis. Layar yang sama dijalankan
 * di server oleh jalankanServer pada build biasa.
 */
export function HalamanStatis(props: { layar: Layar; param?: Record<string, string>; judul?: string }) {
  return (
    <Suspense fallback={<Memuat />}>
      <Dalam {...props} />
    </Suspense>
  );
}
