"use client";
import Link from "@/components/Taut";
import { useState } from "react";
import { kirimKe, usePindahSesi } from "@/lib/klien";
import { STATIS } from "@/lib/target";
import { IsianSandi } from "./IsianSandi";
import { Pesan } from "./Keadaan";

export function FormMasuk({ next, demo, emailAwal = "" }: { next?: string; demo: boolean; emailAwal?: string }) {
  const [sibuk, setSibuk] = useState<"masuk" | "demo" | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [email, setEmail] = useState(emailAwal);
  const [sandi, setSandi] = useState("");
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
        ? "Email atau kata sandi tidak cocok. Periksa lagi, atau tekan “Lupa kata sandi?”."
        : r.pesan,
    );
  }

  return (
    <div className="space-y-3">
      {galat ? <Pesan jenis="gagal">{galat}</Pesan> : null}
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          void masuk("/api/sesi/masuk", { email: email.trim(), password: sandi }, "masuk");
        }}
      >
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" inputMode="email" autoCapitalize="none" className="isian" placeholder="nama@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <IsianSandi id="password" name="password" label="Kata sandi" autoComplete="current-password" value={sandi} onChange={setSandi} />
          <p className="mt-1 text-right text-sm">
            <Link href={email.trim() ? `/lupa-sandi?email=${encodeURIComponent(email.trim())}` : "/lupa-sandi"} className="tautan inline-flex min-h-11 items-center">
              Lupa kata sandi?
            </Link>
          </p>
        </div>
        <button type="submit" className="tombol tombol-utama min-h-12 w-full" disabled={sibuk !== null}>
          {sibuk === "masuk" ? "Sedang masuk…" : "Masuk"}
        </button>
      </form>
      {demo ? (
        <div>
          <button type="button" className="tombol tombol-kedua min-h-12 w-full" disabled={sibuk !== null} onClick={() => void masuk("/api/sesi/demo", {}, "demo")}>
            {sibuk === "demo" ? "Sedang masuk…" : "Masuk dengan akun demo"}
          </button>
          <p className="petunjuk text-center">
            {STATIS ? "Data contoh. Jangan isi email atau kata sandi asli Anda." : "Data fiktif, bisa berganti peran."}
          </p>
        </div>
      ) : null}
    </div>
  );
}
