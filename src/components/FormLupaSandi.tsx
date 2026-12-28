"use client";
import { Formulir } from "./Formulir";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { petaJalur } from "@/lib/jalur";
import { kirimKe } from "@/lib/klien";
import { IsianSandi } from "./IsianSandi";
import { Pesan } from "./Keadaan";
import { SyaratSandi, sandiLayak } from "./SyaratSandi";

const JEDA_KIRIM_ULANG = 60;

function pesanGalat(kode: string, pesan: string): string {
  if (kode === "DEMO_ACCOUNT") return "Kata sandi akun bersama ini tidak bisa diubah. Daftar akun sendiri untuk memakai fitur ini.";
  if (kode === "EMAIL_NOT_CONFIGURED") return "Server ini belum bisa mengirim email, jadi kode tidak dapat dikirim. Hubungi pengelola NANDUR.";
  if (kode === "RATE_LIMITED") return "Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.";
  return pesan;
}

/** Lupa kata sandi dalam tiga langkah: email, kode 6 angka, kata sandi baru. */
export function FormLupaSandi({ emailAwal = "" }: { emailAwal?: string }) {
  const router = useRouter();
  const [langkah, setLangkah] = useState<1 | 2 | 3>(1);
  const [email, setEmail] = useState(emailAwal);
  const [kode, setKode] = useState("");
  const [sandi, setSandi] = useState("");
  const [kodeDemo, setKodeDemo] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [galatSandi, setGalatSandi] = useState<string | undefined>();
  const [sisa, setSisa] = useState(0);
  const judul = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (sisa <= 0) return;
    const t = setTimeout(() => setSisa((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [sisa]);
  // Pindah langkah: fokus ke judul langkah supaya pembaca layar dan papan ketik ikut pindah.
  useEffect(() => {
    if (langkah > 1) judul.current?.focus();
  }, [langkah]);

  async function mintaKode(): Promise<boolean> {
    setSibuk(true);
    setGalat(null);
    const r = await kirimKe<{ sent: boolean; demoCode?: string }>("/api/sesi/lupa-sandi", { body: { email: email.trim() } });
    setSibuk(false);
    if (!r.ok) {
      setGalat(pesanGalat(r.kode, r.rincian.email ?? r.pesan));
      return false;
    }
    setKodeDemo(typeof r.data?.demoCode === "string" ? r.data.demoCode : null);
    setSisa(JEDA_KIRIM_ULANG);
    return true;
  }

  const langkahTeks = <p role="status" className="text-xs font-semibold text-lumut">Langkah {langkah} dari 3</p>;

  if (langkah === 1) {
    return (
      <Formulir
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await mintaKode()) setLangkah(2);
        }}
      >
        {langkahTeks}
        <h2 className="text-xl">Email akun Anda</h2>
        {galat ? <Pesan jenis="gagal">{galat}</Pesan> : null}
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" inputMode="email" autoCapitalize="none" className="isian" placeholder="nama@email.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-describedby="p-email" />
          <p id="p-email" className="petunjuk">Kami kirim kode 6 angka ke email ini bila terdaftar.</p>
        </div>
        <button type="submit" className="tombol tombol-utama min-h-[52px] w-full" disabled={sibuk}>
          {sibuk ? "Mengirim kode…" : "Kirim kode"}
        </button>
      </Formulir>
    );
  }

  if (langkah === 2) {
    return (
      <Formulir
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          if (kode.length === 6) {
            setGalat(null);
            setLangkah(3);
          }
        }}
      >
        {langkahTeks}
        <h2 ref={judul} tabIndex={-1} className="text-xl outline-none">Masukkan kode</h2>
        <p className="text-sm">
          Kode 6 angka dikirim ke <strong className="break-all">{email.trim()}</strong> bila email itu terdaftar. Kode berlaku 15 menit.
        </p>
        {kodeDemo ? (
          <p role="status" className="rounded-md border border-garis bg-putih px-4 py-3 text-sm text-tinta">
            Versi pratinjau: email belum dikirim. Kode Anda <strong className="angka text-base tracking-widest">{kodeDemo}</strong>
          </p>
        ) : null}
        {galat ? <Pesan jenis="gagal">{galat}</Pesan> : null}
        <div>
          <label htmlFor="kode" className="label">Kode 6 angka</label>
          <input
            id="kode"
            name="kode"
            inputMode="numeric"
            pattern="[0-9]{6}"
            autoComplete="one-time-code"
            required
            className="isian angka text-center font-display text-2xl font-semibold tracking-[0.5em]"
            value={kode}
            onChange={(e) => setKode(e.target.value.replace(/\D/g, "").slice(0, 6))}
            onPaste={(e) => {
              // Tempel dari email sering membawa spasi atau tanda hubung.
              e.preventDefault();
              setKode(e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6));
            }}
            aria-describedby="p-kode"
          />
          <p id="p-kode" className="petunjuk">Anda bisa menempel kode langsung dari email.</p>
        </div>
        <button type="submit" className="tombol tombol-utama min-h-[52px] w-full" disabled={kode.length !== 6}>
          Lanjut
        </button>
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <button type="button" className="tombol tombol-polos" onClick={() => setLangkah(1)}>
            Ganti email
          </button>
          {sisa > 0 ? (
            <span className="text-lumut" aria-live="off">Kirim ulang dalam {sisa} detik</span>
          ) : (
            <button type="button" className="tombol tombol-polos" disabled={sibuk} onClick={() => void mintaKode().then((ok) => ok && setKode(""))}>
              {sibuk ? "Mengirim…" : "Kirim ulang kode"}
            </button>
          )}
        </div>
      </Formulir>
    );
  }

  return (
    <Formulir
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        if (!sandiLayak(sandi)) {
          setGalatSandi("Kata sandi belum memenuhi semua syarat di bawah.");
          return;
        }
        setGalatSandi(undefined);
        setSibuk(true);
        setGalat(null);
        const r = await kirimKe<unknown>("/api/sesi/atur-ulang-sandi", { body: { email: email.trim(), code: kode, password: sandi } });
        setSibuk(false);
        if (r.ok) {
          router.push(petaJalur(`/masuk?pesan=sandi-baru&email=${encodeURIComponent(email.trim())}`));
          return;
        }
        if (r.kode === "INVALID_CODE") {
          setKode("");
          setGalat("Kode salah atau sudah kedaluwarsa. Periksa lagi kodenya, atau minta kode baru.");
          setLangkah(2);
          return;
        }
        if (r.rincian.password) setGalatSandi(r.rincian.password);
        else setGalat(pesanGalat(r.kode, r.pesan));
      }}
    >
      {langkahTeks}
      <h2 ref={judul} tabIndex={-1} className="text-xl outline-none">Kata sandi baru</h2>
      {galat ? <Pesan jenis="gagal">{galat}</Pesan> : null}
      <div>
        <IsianSandi id="password" name="password" label="Kata sandi baru" autoComplete="new-password" value={sandi} onChange={setSandi} galat={galatSandi} deskripsiOleh="syarat-sandi" />
        <SyaratSandi nilai={sandi} id="syarat-sandi" />
      </div>
      <div className="flex flex-col-reverse gap-3 sm:flex-row">
        <button type="button" className="tombol tombol-kedua min-h-[52px]" onClick={() => setLangkah(2)} disabled={sibuk}>
          Kembali
        </button>
        <button type="submit" className="tombol tombol-utama min-h-[52px] flex-1" disabled={sibuk}>
          {sibuk ? "Menyimpan…" : "Simpan kata sandi"}
        </button>
      </div>
    </Formulir>
  );
}
