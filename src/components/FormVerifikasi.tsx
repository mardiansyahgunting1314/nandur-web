"use client";
import { useState } from "react";
import { kirim, useSegarkan } from "@/lib/klien";
import { STATIS } from "@/lib/target";
import type { User } from "@/lib/types";
import { Pesan } from "./Keadaan";
import { TERIMA_FOTO, UnggahBerkas, type BerkasTerunggah } from "./UnggahBerkas";

type Kunci = "idNumber" | "bankName" | "bankAccount" | "bankHolder";

function tanpa(o: Record<string, string>, ...kunci: string[]): Record<string, string> {
  return Object.fromEntries(Object.entries(o).filter(([k]) => !kunci.includes(k)));
}

export function FormVerifikasi({ namaAkun }: { namaAkun: string }) {
  const segarkan = useSegarkan();
  const [f, setF] = useState<Record<Kunci, string>>({ idNumber: "", bankName: "", bankAccount: "", bankHolder: namaAkun });
  const [ktp, setKtp] = useState<BerkasTerunggah | null>(null);
  const [salah, setSalah] = useState<Record<string, string>>({});
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState(false);

  const atribut = (k: Kunci, petunjuk?: boolean) => ({
    id: `v-${k}`,
    name: k,
    value: f[k],
    "aria-invalid": salah[k] ? (true as const) : undefined,
    "aria-describedby": salah[k] ? `g-${k}` : petunjuk ? `p-${k}` : undefined,
  });
  const ubah = (k: Kunci, hanyaAngka = false) => (e: { target: { value: string } }) => {
    const v = hanyaAngka ? e.target.value.replace(/\D/g, "") : e.target.value;
    setF((s) => ({ ...s, [k]: v }));
    if (salah[k]) setSalah((v) => tanpa(v, k));
  };
  const pesanSalah = (k: string) =>
    salah[k] ? (
      <p id={`g-${k}`} className="mt-1 text-xs font-semibold text-bahaya">
        {salah[k]}
      </p>
    ) : null;

  async function kirimData() {
    const g: Record<string, string> = {};
    if (!/^\d{16}$/.test(f.idNumber)) g.idNumber = `NIK harus 16 angka. Yang terisi baru ${f.idNumber.length} angka.`;
    if (!f.bankName.trim()) g.bankName = "Isi nama bank, misalnya \"BRI\".";
    if (!/^\d{6,20}$/.test(f.bankAccount)) g.bankAccount = "Nomor rekening berisi 6 sampai 20 angka, tanpa spasi atau tanda.";
    if (!f.bankHolder.trim()) g.bankHolder = "Isi nama pemilik rekening seperti di buku tabungan.";
    if (!ktp) g.ktpUploadId = "Unggah foto KTP dulu.";
    setSalah(g);
    const pertama = Object.keys(g)[0];
    if (pertama) {
      setGalat("Masih ada isian yang perlu diperbaiki. Lihat keterangan merah di bawah isiannya.");
      document.getElementById(`v-${pertama}`)?.focus();
      return;
    }
    setGalat(null);
    setSibuk(true);
    const r = await kirim<User>("me/verification", {
      body: { idNumber: f.idNumber, bankName: f.bankName.trim(), bankAccount: f.bankAccount, bankHolder: f.bankHolder.trim(), ktpUploadId: ktp?.id },
    });
    if (!r.ok) {
      setSibuk(false);
      setSalah(r.rincian);
      if (r.rincian.ktpUploadId) setKtp(null);
      setGalat(`Data belum terkirim: ${r.pesan}`);
      return;
    }
    segarkan("/petani/verifikasi?pesan=terkirim");
  }

  return (
    <form
      className="space-y-5"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void kirimData();
      }}
    >
      {STATIS ? (
        <Pesan jenis="info">
          Ini demo: data di formulir ini hanya tersimpan di peramban Anda. Pakai angka karangan, jangan NIK, rekening, atau KTP asli.
        </Pesan>
      ) : null}
      {galat ? <Pesan jenis="gagal">{galat}</Pesan> : null}
      <div>
        <label htmlFor="v-idNumber" className="label">NIK (16 angka)</label>
        <input {...atribut("idNumber", true)} onChange={ubah("idNumber", true)} className="isian angka" inputMode="numeric" pattern="[0-9]*" maxLength={16} autoComplete="off" />
        {pesanSalah("idNumber") ?? <p id="p-idNumber" className="petunjuk">Nomor Induk Kependudukan di KTP Anda.</p>}
      </div>
      <div id="v-ktpUploadId" tabIndex={-1}>
        <p className="label">Foto KTP</p>
        {ktp ? (
          <p className="flex flex-wrap items-center gap-3 rounded-md border border-garis px-3 py-1 text-sm">
            <span role="status" className="min-w-0 flex-1 truncate">Terunggah: {ktp.nama}</span>
            <button type="button" className="tombol tombol-polos text-xs" onClick={() => setKtp(null)} disabled={sibuk}>Ganti foto</button>
          </p>
        ) : (
          <UnggahBerkas
            teks="Pilih foto KTP"
            terima={TERIMA_FOTO}
            visibility="PRIVATE"
            mati={sibuk}
            petunjuk="Foto JPG, PNG, atau WEBP. Pastikan tulisan terbaca dan tidak terpotong."
            onSelesai={(b) => {
              setKtp(b);
              setSalah((v) => tanpa(v, "ktpUploadId"));
            }}
          />
        )}
        {pesanSalah("ktpUploadId")}
      </div>
      <fieldset className="space-y-4 border-t border-garis pt-5">
        <legend className="font-display text-lg font-semibold text-daun-900">Rekening untuk menerima dana</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="v-bankName" className="label">Nama bank</label>
            <input {...atribut("bankName")} onChange={ubah("bankName")} className="isian" maxLength={40} autoComplete="off" />
            {pesanSalah("bankName")}
          </div>
          <div>
            <label htmlFor="v-bankAccount" className="label">Nomor rekening</label>
            <input {...atribut("bankAccount")} onChange={ubah("bankAccount", true)} className="isian angka" inputMode="numeric" pattern="[0-9]*" maxLength={20} autoComplete="off" />
            {pesanSalah("bankAccount")}
          </div>
        </div>
        <div>
          <label htmlFor="v-bankHolder" className="label">Nama pemilik rekening</label>
          <input {...atribut("bankHolder", true)} onChange={ubah("bankHolder")} className="isian" maxLength={80} autoComplete="off" />
          {pesanSalah("bankHolder") ?? <p id="p-bankHolder" className="petunjuk">Harus sama dengan nama di KTP, supaya pencairan dana tidak tertahan.</p>}
        </div>
      </fieldset>
      <button type="submit" className="tombol tombol-utama min-h-12 w-full sm:w-auto" disabled={sibuk}>
        {sibuk ? "Mengirim…" : "Kirim untuk diperiksa"}
      </button>
    </form>
  );
}
