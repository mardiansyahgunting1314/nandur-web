"use client";
import { Formulir } from "./Formulir";
import { useState } from "react";
import { kirimKe, usePindahSesi } from "@/lib/klien";
import { STATIS } from "@/lib/target";
import { IsianSandi } from "./IsianSandi";
import { Pesan } from "./Keadaan";
import { SyaratSandi, sandiLayak } from "./SyaratSandi";

const PERAN = [
  { value: "INVESTOR", nama: "Menanam", isi: "Danai pohon di lahan petani dan pantau tumbuhnya.", sebagai: "Penanam" },
  { value: "FARMER", nama: "Mengelola kebun", isi: "Kerjakan budidaya sebagai Cultivator Online. Petani pemilik lahan juga bisa.", sebagai: "Cultivator Online" },
  { value: "BUYER", nama: "Membeli hasil panen", isi: "Beli buah atau kayu langsung dari Cultivator Online.", sebagai: "Pembeli" },
] as const;

/** Daftar dalam dua langkah. Kembali ke langkah 1 tidak menghapus isian langkah 2. */
export function FormDaftar({ next, peranAwal, onLangkah }: { next?: string; peranAwal: string; onLangkah?: (n: 1 | 2) => void }) {
  const [langkah, setLangkahRaw] = useState<1 | 2>(1);
  const [peran, setPeran] = useState(peranAwal);
  const [isi, setIsi] = useState({ name: "", email: "", phone: "" });
  const [sandi, setSandi] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [rincian, setRincian] = useState<Record<string, string>>({});
  const pindah = usePindahSesi();
  const setLangkah = (n: 1 | 2) => {
    setLangkahRaw(n);
    onLangkah?.(n);
  };
  const terpilih = PERAN.find((p) => p.value === peran) ?? PERAN[0];

  const salah = (k: string) =>
    rincian[k] ? (
      <p id={`g-${k}`} className="mt-1 text-xs font-semibold text-bahaya">
        {rincian[k]}
      </p>
    ) : null;
  const atribut = (k: keyof typeof isi) => ({
    id: k,
    name: k,
    className: "isian",
    required: true,
    value: isi[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => setIsi((v) => ({ ...v, [k]: e.target.value })),
    "aria-invalid": rincian[k] ? true : undefined,
    "aria-describedby": rincian[k] ? `g-${k}` : undefined,
  });

  if (langkah === 1) {
    return (
      <Formulir
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setLangkah(2);
        }}
      >
        <p role="status" className="text-xs font-semibold text-lumut">Langkah 1 dari 2</p>
        <fieldset>
          <legend className="font-display text-xl font-semibold text-daun-900">Anda ingin apa?</legend>
          <div className="mt-3 grid gap-3">
            {PERAN.map((p) => (
              <label
                key={p.value}
                className="flex min-h-[64px] cursor-pointer items-center gap-3 rounded-[18px] border-[1.5px] border-lumut bg-putih/95 px-4 py-3 has-[:checked]:border-daun-700 has-[:checked]:bg-daun-100 has-[:checked]:ring-2 has-[:checked]:ring-daun-700 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-kunyit-500"
              >
                <input type="radio" name="role" value={p.value} checked={peran === p.value} onChange={() => setPeran(p.value)} className="h-5 w-5 shrink-0 accent-daun-700" />
                <span>
                  <span className="block font-semibold text-tinta">{p.nama}</span>
                  <span className="block text-sm text-lumut">{p.isi}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <button type="submit" className="tombol tombol-utama min-h-[52px] w-full">Lanjut</button>
      </Formulir>
    );
  }

  return (
    <Formulir
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!sandiLayak(sandi)) {
          setRincian({ password: "Kata sandi belum memenuhi semua syarat di bawah." });
          return;
        }
        setSibuk(true);
        setGalat(null);
        setRincian({});
        const r = await kirimKe<{ tujuan: string }>("/api/sesi/daftar", {
          body: { name: isi.name.trim(), email: isi.email.trim(), phone: isi.phone.trim(), password: sandi, role: peran, next },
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
      <p role="status" className="text-xs font-semibold text-lumut">Langkah 2 dari 2 · mendaftar sebagai {terpilih.sebagai}</p>
      <h2 className="text-xl">Data singkat Anda</h2>
      {STATIS ? <p className="text-xs text-lumut">Versi pratinjau: gunakan data contoh, bukan data pribadi.</p> : null}
      {galat ? <Pesan jenis="gagal">{galat}</Pesan> : null}
      <div>
        <label htmlFor="name" className="label">Nama lengkap</label>
        <input autoComplete="name" {...atribut("name")} />
        {salah("name")}
      </div>
      <div>
        <label htmlFor="email" className="label">Email</label>
        <input type="email" autoComplete="email" inputMode="email" autoCapitalize="none" placeholder="nama@email.com" {...atribut("email")} />
        {salah("email")}
      </div>
      <div>
        <label htmlFor="phone" className="label">Nomor HP</label>
        <input type="tel" autoComplete="tel" inputMode="tel" placeholder="08…" {...atribut("phone")} />
        {salah("phone")}
      </div>
      <div>
        <IsianSandi id="password" name="password" label="Kata sandi" autoComplete="new-password" value={sandi} onChange={setSandi} galat={rincian.password} deskripsiOleh="syarat-sandi" />
        <SyaratSandi nilai={sandi} id="syarat-sandi" />
      </div>
      <div className="flex flex-col-reverse gap-3 sm:flex-row">
        <button type="button" className="tombol tombol-kedua min-h-[52px]" onClick={() => setLangkah(1)} disabled={sibuk}>
          Kembali
        </button>
        <button type="submit" className="tombol tombol-utama min-h-[52px] flex-1" disabled={sibuk}>
          {sibuk ? "Sedang mendaftar…" : "Buat akun"}
        </button>
      </div>
    </Formulir>
  );
}
