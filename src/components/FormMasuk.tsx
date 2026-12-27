"use client";
import Link from "@/components/Taut";
import { useState } from "react";
import { kirimKe, usePindahSesi } from "@/lib/klien";
import { STATIS } from "@/lib/target";
import { Pesan } from "./Keadaan";

export function FormMasuk({ next, demo }: { next?: string; demo: boolean }) {
  const [sibuk, setSibuk] = useState<"masuk" | "demo" | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const pindah = usePindahSesi();

  async function masuk(url: string, body: Record<string, unknown>, jenis: "masuk" | "demo") {
    setSibuk(jenis);
    setGalat(null);
    const r = await kirimKe<{ tujuan: string }>(url, { body: { ...body, next } });
    if (r.ok) {
      pindah(r.data.tujuan);
      return;
    }
    setSibuk(null);
    setGalat(
      r.kode === "UNAUTHENTICATED" || r.kode === "VALIDATION_ERROR"
        ? "Email atau kata sandi tidak cocok. Periksa lagi, lalu coba masuk."
        : r.pesan,
    );
  }

  return (
    <div className="space-y-5">
      {galat ? <Pesan jenis="gagal">{galat}</Pesan> : null}
      {STATIS ? (
        <Pesan jenis="info">
          Demo ini hanya mengenal akun contoh <strong>demo@nandor.com</strong> dengan kata sandi <strong>password123</strong>.
          Jangan isi email atau kata sandi asli Anda.
        </Pesan>
      ) : null}
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void masuk("/api/sesi/masuk", { email: f.get("email"), password: f.get("password") }, "masuk");
        }}
      >
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" inputMode="email" className="isian" />
        </div>
        <div>
          <label htmlFor="password" className="label">Kata sandi</label>
          <input id="password" name="password" type="password" required autoComplete="current-password" className="isian" />
        </div>
        <button type="submit" className="tombol tombol-utama min-h-12 w-full" disabled={sibuk !== null}>
          {sibuk === "masuk" ? "Sedang masuk…" : "Masuk"}
        </button>
      </form>
      {demo ? (
        <div className="rounded-md border border-kunyit-500 bg-kunyit-100 p-4">
          <p className="text-sm font-semibold text-daun-900">Ingin mencoba dulu?</p>
          <p className="mt-1 text-sm text-tinta">
            Akun demo berisi data fiktif. Setelah masuk, Anda bisa berganti peran: penanam, petani, pembeli, atau admin.
          </p>
          <button
            type="button"
            className="tombol tombol-kedua mt-3 w-full"
            disabled={sibuk !== null}
            onClick={() => void masuk("/api/sesi/demo", {}, "demo")}
          >
            {sibuk === "demo" ? "Sedang masuk…" : "Masuk dengan akun demo"}
          </button>
        </div>
      ) : null}
      <p className={STATIS ? "hidden" : "text-sm text-lumut"}>
        Belum punya akun? <Link href={next ? `/daftar?next=${encodeURIComponent(next)}` : "/daftar"} className="tautan">Daftar</Link>
      </p>
    </div>
  );
}
