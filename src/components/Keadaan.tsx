import Link from "@/components/Taut";
import { alamatPenuh } from "@/lib/jalur";
import type { ReactNode } from "react";

/** Keadaan kosong: apa yang belum ada dan langkah berikutnya. */
export function Kosong({ judul, children, aksi }: { judul: string; children?: ReactNode; aksi?: { href: string; teks: string } }) {
  return (
    <div className="rounded-xl border border-dashed border-[#8a9a90] bg-putih px-6 py-10 text-center">
      <svg aria-hidden viewBox="0 0 48 48" className="mx-auto h-10 w-10">
        <path d="M24 44V24" stroke="#55655C" strokeWidth="2.5" strokeLinecap="round" />
        <path d="M24 26C24 16 30 10 40 10C40 20 34 26 24 26Z" fill="#DCEBE2" stroke="#2F8560" strokeWidth="2" />
        <path d="M24 32C24 25 19 20 11 20C11 27 16 32 24 32Z" fill="#DCEBE2" stroke="#2F8560" strokeWidth="2" />
      </svg>
      <p className="mt-3 font-display text-lg font-semibold text-daun-900">{judul}</p>
      {children ? <div className="mx-auto mt-1 max-w-md text-sm text-lumut">{children}</div> : null}
      {aksi ? (
        <Link href={aksi.href} className="tombol tombol-kedua mt-4">
          {aksi.teks}
        </Link>
      ) : null}
    </div>
  );
}

/** Keadaan gagal: sebab dan langkah berikutnya. */
export function Gagal({ pesan, ulang }: { pesan: string; ulang?: string }) {
  return (
    <div role="alert" className="rounded-xl border border-bahaya bg-bahaya-100 px-5 py-4">
      <p className="font-semibold text-bahaya">Data belum bisa dimuat</p>
      <p className="mt-1 text-sm text-tinta">{pesan}</p>
      {ulang ? (
        <a href={alamatPenuh(ulang)} className="tombol tombol-kedua mt-3">
          Coba lagi
        </a>
      ) : null}
    </div>
  );
}

export function Pesan({ jenis, children }: { jenis: "gagal" | "baik" | "info"; children: ReactNode }) {
  const gaya =
    jenis === "gagal"
      ? "border-bahaya bg-bahaya-100 text-tinta"
      : jenis === "baik"
        ? "border-daun-500 bg-daun-100 text-daun-900"
        : "border-kunyit-500 bg-kunyit-100 text-daun-900";
  return (
    <div role={jenis === "gagal" ? "alert" : "status"} className={`rounded-md border px-4 py-3 text-sm ${gaya}`}>
      {children}
    </div>
  );
}

export function Rangka({ baris = 3 }: { baris?: number }) {
  return (
    <div className="wadah py-10" aria-busy="true">
      <p className="sr-only" role="status">
        Sedang memuat…
      </p>
      <div className="rangka h-9 w-64 max-w-full" />
      <div className="rangka mt-3 h-5 w-96 max-w-full" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: baris }).map((_, i) => (
          <div key={i} className="rangka h-44" />
        ))}
      </div>
    </div>
  );
}

export function JudulHalaman({ eyebrow, judul, children, aksi }: { eyebrow?: string; judul: string; children?: ReactNode; aksi?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <h1 className="mt-1 text-2xl">{judul}</h1>
        {children ? <div className="mt-2 max-w-2xl text-lumut">{children}</div> : null}
      </div>
      {aksi}
    </div>
  );
}

export function Halaman({ meta, dasar, query }: { meta?: { page: number; pageSize: number; total: number }; dasar: string; query?: Record<string, string | undefined> }) {
  if (!meta || meta.total <= meta.pageSize) return null;
  const jumlah = Math.ceil(meta.total / meta.pageSize);
  const buat = (p: number) => {
    const q = new URLSearchParams();
    for (const [k, v] of Object.entries(query ?? {})) if (v) q.set(k, v);
    if (p > 1) q.set("page", String(p));
    const s = q.toString();
    return s ? `${dasar}?${s}` : dasar;
  };
  return (
    <nav aria-label="Halaman" className="mt-6 flex items-center justify-between gap-4 text-sm">
      {meta.page > 1 ? (
        <Link className="tombol tombol-kedua" href={buat(meta.page - 1)}>
          Sebelumnya
        </Link>
      ) : (
        <span />
      )}
      <span className="text-lumut angka">
        Halaman {meta.page} dari {jumlah}
      </span>
      {meta.page < jumlah ? (
        <Link className="tombol tombol-kedua" href={buat(meta.page + 1)}>
          Berikutnya
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
