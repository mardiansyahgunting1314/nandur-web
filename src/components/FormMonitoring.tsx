"use client";
import { useRef, useState } from "react";
import { kirim, unggah, useSegarkan } from "@/lib/klien";
import { pilihan } from "@/lib/labels";
import { STATIS } from "@/lib/target";
import type { Inspection } from "@/lib/types";
import { Formulir } from "./Formulir";
import { Pesan } from "./Keadaan";

const MAKS_FOTO = 6;
/** Pada target statis berkas disimpan di peramban, jadi foto dibuat lebih kecil. */
const [SISI, BATAS] = STATIS ? [900, 150 * 1024] : [1600, 4 * 1024 * 1024];

/** Foto kamera HP bisa belasan MB: dikecilkan dulu supaya cepat terkirim dari kebun. */
async function kecilkan(file: File): Promise<File> {
  const gambar = await createImageBitmap(file);
  let skala = Math.min(1, SISI / Math.max(gambar.width, gambar.height));
  const kanvas = document.createElement("canvas");
  let hasil: Blob | null = null;
  for (let coba = 0; coba < 5; coba++, skala *= 0.75) {
    kanvas.width = Math.max(1, Math.round(gambar.width * skala));
    kanvas.height = Math.max(1, Math.round(gambar.height * skala));
    kanvas.getContext("2d")?.drawImage(gambar, 0, 0, kanvas.width, kanvas.height);
    hasil = await new Promise<Blob | null>((ok) => kanvas.toBlob(ok, "image/jpeg", 0.8));
    if (hasil && hasil.size <= BATAS) break;
  }
  gambar.close();
  if (!hasil) throw new Error("gambar tidak terbaca");
  return new File([hasil], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
}

/** Hari ini menurut WIB, untuk nilai awal dan batas tanggal kunjungan. */
const hariIni = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);

function bacaAngka(v: FormDataEntryValue | null): number | null {
  const s = String(v ?? "").trim().replace(",", ".");
  return s === "" ? null : Number(s);
}

export function FormMonitoring({ idKebun, jumlahPohon, ditanam }: { idKebun: string; jumlahPohon: number; ditanam: string }) {
  const segarkan = useSegarkan();
  const [hari] = useState(hariIni);
  const [foto, setFoto] = useState<{ id: string; nama: string }[]>([]);
  const [mengunggah, setMengunggah] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [rincian, setRincian] = useState<Record<string, string>>({});
  const berkas = useRef<HTMLInputElement>(null);

  const salah = (k: string) =>
    rincian[k] ? (
      <p id={`g-${k}`} role="alert" className="mt-1 text-xs font-semibold text-bahaya">{rincian[k]}</p>
    ) : null;
  const atribut = (k: string, petunjuk?: string) => ({
    id: k,
    name: k,
    "aria-invalid": rincian[k] ? (true as const) : undefined,
    "aria-describedby": rincian[k] ? `g-${k}` : petunjuk,
  });

  async function tambahFoto(daftar: FileList | null) {
    const dipilih = Array.from(daftar ?? []);
    if (berkas.current) berkas.current.value = "";
    if (!dipilih.length) return;
    const muat = dipilih.slice(0, MAKS_FOTO - foto.length);
    setMengunggah(true);
    let pesan = dipilih.length > muat.length ? `Paling banyak ${MAKS_FOTO} foto. Sisanya tidak ditambahkan.` : "";
    for (const f of muat) {
      try {
        const u = await unggah(await kecilkan(f), "PUBLIC");
        if (u.ok) setFoto((v) => [...v, { id: u.data.id, nama: f.name }]);
        else pesan = `Foto "${f.name}" gagal diunggah: ${u.pesan}`;
      } catch {
        pesan = `Foto "${f.name}" tidak bisa dibaca. Pilih foto JPG, PNG, atau WEBP.`;
      }
    }
    setMengunggah(false);
    setRincian((v) => ({ ...v, photoIds: pesan }));
  }

  return (
    <Formulir
      noValidate
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const hidup = bacaAngka(f.get("aliveCount"));
        const tinggi = bacaAngka(f.get("avgHeightCm"));
        const diameter = bacaAngka(f.get("avgDiameterCm"));
        const tgl = String(f.get("visitedOn") ?? "");
        const catatan = String(f.get("notes") ?? "").trim();
        const kondisi = f.get("condition");
        const s: Record<string, string> = {};
        if (!tgl) s.visitedOn = "Pilih tanggal kunjungan.";
        else if (tgl > hari) s.visitedOn = "Tanggal kunjungan tidak boleh di masa depan.";
        else if (tgl < ditanam) s.visitedOn = "Tanggal ini lebih awal dari tanggal tanam.";
        if (hidup === null || !Number.isInteger(hidup) || hidup < 0) s.aliveCount = "Isi jumlah pohon hidup dengan angka bulat.";
        else if (hidup > jumlahPohon) s.aliveCount = `Kebun ini hanya berisi ${jumlahPohon} pohon.`;
        if (tinggi !== null && !(tinggi > 0 && tinggi <= 10000)) s.avgHeightCm = "Isi tinggi dalam cm, misalnya 120.";
        if (diameter !== null && !(diameter > 0 && diameter <= 1000)) s.avgDiameterCm = "Isi diameter dalam cm, misalnya 2,5.";
        if (!kondisi) s.condition = "Pilih keadaan kebun.";
        if (!catatan) s.notes = "Tulis apa yang Anda lihat di kebun.";
        if (!foto.length) s.photoIds = "Tambahkan paling sedikit satu foto.";
        setRincian(s);
        setGalat(null);
        if (Object.keys(s).length) {
          setGalat("Ada isian yang perlu diperbaiki. Lihat keterangan di bawah kolomnya.");
          return;
        }
        setSibuk(true);
        const r = await kirim<Inspection>("monitoring/inspections", {
          body: { investmentId: idKebun, visitedOn: tgl, aliveCount: hidup, avgHeightCm: tinggi, avgDiameterCm: diameter, condition: kondisi, notes: catatan, photoIds: foto.map((x) => x.id) },
        });
        setSibuk(false);
        if (!r.ok) {
          setGalat(r.pesan);
          setRincian(r.rincian);
          return;
        }
        segarkan("/monitoring?pesan=tercatat");
      }}
    >
      {galat ? <Pesan jenis="gagal">{galat}</Pesan> : null}
      <div>
        <label htmlFor="visitedOn" className="label">Tanggal kunjungan</label>
        <input type="date" className="isian angka" defaultValue={hari} min={ditanam} max={hari} {...atribut("visitedOn")} />
        {salah("visitedOn")}
      </div>
      <div>
        <label htmlFor="aliveCount" className="label">Pohon yang hidup</label>
        <input className="isian angka" inputMode="numeric" {...atribut("aliveCount", "p-hidup")} />
        {salah("aliveCount") ?? <p id="p-hidup" className="petunjuk">Dari {jumlahPohon} pohon di kebun ini.</p>}
      </div>
      <fieldset>
        <legend className="label">Keadaan kebun</legend>
        <div className="grid grid-cols-3 gap-2">
          {pilihan("condition").map((p) => (
            <label key={p.value} className="flex min-h-12 cursor-pointer items-center gap-2 rounded-md border border-lumut bg-putih px-3 font-semibold has-[:checked]:border-daun-700 has-[:checked]:bg-daun-100 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-kunyit-500">
              <input type="radio" name="condition" value={p.value} className="h-4 w-4 accent-daun-700" />
              {p.label}
            </label>
          ))}
        </div>
        {salah("condition")}
      </fieldset>
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-3">
        <div>
          <label htmlFor="avgHeightCm" className="label">Tinggi rata-rata, cm (boleh kosong)</label>
          <input className="isian angka" inputMode="decimal" {...atribut("avgHeightCm")} />
          {salah("avgHeightCm")}
        </div>
        <div>
          <label htmlFor="avgDiameterCm" className="label">Diameter rata-rata, cm (boleh kosong)</label>
          <input className="isian angka" inputMode="decimal" {...atribut("avgDiameterCm")} />
          {salah("avgDiameterCm")}
        </div>
      </div>
      <div>
        <label htmlFor="notes" className="label">Catatan</label>
        <textarea className="isian min-h-24" maxLength={2000} placeholder="Misalnya: daun hijau, dua pohon terserang hama" {...atribut("notes")} />
        {salah("notes")}
      </div>
      <div>
        <p className="label" id="l-foto">Foto kebun</p>
        {foto.length ? (
          <ul className="mb-3 space-y-1">
            {foto.map((x) => (
              <li key={x.id} className="flex items-center justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">{x.nama}</span>
                <button type="button" className="tombol tombol-polos text-xs" onClick={() => setFoto((v) => v.filter((y) => y.id !== x.id))}>
                  Hapus<span className="sr-only"> {x.nama}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <input ref={berkas} id="foto" type="file" accept="image/*" multiple className="peer sr-only" disabled={mengunggah || foto.length >= MAKS_FOTO} aria-describedby="p-foto" onChange={(e) => void tambahFoto(e.target.files)} />
        <label htmlFor="foto" className="tombol tombol-kedua peer-focus-visible:outline-3 peer-focus-visible:outline-kunyit-500" aria-disabled={mengunggah || foto.length >= MAKS_FOTO ? true : undefined}>
          {mengunggah ? "Sedang mengunggah…" : foto.length ? "Tambah foto lagi" : "Pilih foto"}
        </label>
        <p id="p-foto" className="petunjuk">1 sampai {MAKS_FOTO} foto. Foto terlihat oleh penanam.{STATIS ? " Versi pratinjau: gunakan foto contoh." : ""}</p>
        {salah("photoIds")}
      </div>
      <button type="submit" className="tombol tombol-utama min-h-[52px] w-full" disabled={sibuk || mengunggah}>
        {sibuk ? "Sedang menyimpan…" : "Simpan kunjungan"}
      </button>
    </Formulir>
  );
}
