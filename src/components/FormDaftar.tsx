"use client";
import Link from "@/components/Taut";
import { useState } from "react";
import { kirimKe, usePindahSesi } from "@/lib/klien";
import { Pesan } from "./Keadaan";

const PERAN = [
  { value: "INVESTOR", nama: "Penanam", isi: "Saya ingin menanam pohon dan memantaunya." },
  { value: "FARMER", nama: "Petani", isi: "Saya punya lahan dan siap merawat pohon." },
  { value: "BUYER", nama: "Pembeli", isi: "Saya ingin membeli hasil panen." },
];

export function FormDaftar({ next, peranAwal }: { next?: string; peranAwal: string }) {
  const [sibuk, setSibuk] = useState(false);
  const pindah = usePindahSesi();
  const [galat, setGalat] = useState<string | null>(null);
  const [rincian, setRincian] = useState<Record<string, string>>({});

  const salah = (k: string) =>
    rincian[k] ? (
      <p id={`g-${k}`} className="mt-1 text-xs font-semibold text-bahaya">
        {rincian[k]}
      </p>
    ) : null;
  const atribut = (k: string) => ({ "aria-invalid": rincian[k] ? true : undefined, "aria-describedby": rincian[k] ? `g-${k}` : `p-${k}` });

  return (
    <form
      className="space-y-5"
      noValidate={false}
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setSibuk(true);
        setGalat(null);
        setRincian({});
        const r = await kirimKe<{ tujuan: string }>("/api/sesi/daftar", {
          body: { name: f.get("name"), email: f.get("email"), phone: f.get("phone"), password: f.get("password"), role: f.get("role"), next },
        });
        if (r.ok) {
          pindah(r.data.tujuan);
          return;
        }
        setSibuk(false);
        setRincian(r.rincian);
        setGalat(r.kode === "CONFLICT" ? "Email ini sudah terdaftar. Silakan masuk, atau pakai email lain." : r.pesan);
      }}
    >
      {galat ? <Pesan jenis="gagal">{galat}</Pesan> : null}
      <fieldset>
        <legend className="label">Saya mendaftar sebagai</legend>
        <div className="mt-1 grid gap-2">
          {PERAN.map((p) => (
            <label key={p.value} className="flex cursor-pointer items-start gap-3 rounded-md border border-[#8a9a90] bg-putih p-3 has-[:checked]:border-daun-700 has-[:checked]:bg-daun-100 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-kunyit-500">
              <input type="radio" name="role" value={p.value} defaultChecked={p.value === peranAwal} required className="mt-1 h-4 w-4 accent-daun-700" />
              <span>
                <span className="block font-semibold">{p.nama}</span>
                <span className="block text-sm text-lumut">{p.isi}</span>
              </span>
            </label>
          ))}
        </div>
        {salah("role")}
      </fieldset>
      <div>
        <label htmlFor="name" className="label">Nama lengkap</label>
        <input id="name" name="name" required autoComplete="name" className="isian" {...atribut("name")} />
        {salah("name")}
      </div>
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input id="email" name="email" type="email" required autoComplete="email" inputMode="email" className="isian" {...atribut("email")} />
        {salah("email")}
      </div>
      <div>
        <label htmlFor="phone" className="label">Nomor HP</label>
        <input id="phone" name="phone" type="tel" required autoComplete="tel" inputMode="tel" className="isian" placeholder="08…" {...atribut("phone")} />
        {salah("phone")}
      </div>
      <div>
        <label htmlFor="password" className="label">Kata sandi</label>
        <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className="isian" {...atribut("password")} />
        <p id="p-password" className="petunjuk">Minimal 8 huruf atau angka.</p>
        {salah("password")}
      </div>
      <button type="submit" className="tombol tombol-utama min-h-12 w-full" disabled={sibuk}>
        {sibuk ? "Sedang mendaftar…" : "Buat akun"}
      </button>
      <p className="text-sm text-lumut">
        Sudah punya akun? <Link href="/masuk" className="tautan">Masuk</Link>
      </p>
    </form>
  );
}
