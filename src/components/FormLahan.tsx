"use client";
/* eslint-disable @next/next/no-img-element */
import { Formulir } from "./Formulir";
import Link from "@/components/Taut";
import { useState } from "react";
import { kirim, useSegarkan } from "@/lib/klien";
import { label, pilihan } from "@/lib/labels";
import { alamatBerkas } from "@/lib/media";
import type { Land, LandDocumentType } from "@/lib/types";
import { DialogKonfirmasi } from "./DialogKonfirmasi";
import { Pesan } from "./Keadaan";
import { TERIMA_DOKUMEN, TERIMA_FOTO, UnggahBerkas } from "./UnggahBerkas";

const SARANA = ["Sumber air", "Listrik", "Jalan kebun", "Pondok atau gudang", "Pagar", "Sinyal HP"];
const MAKS_FOTO = 6;
const MAKS_DOKUMEN = 4;

type Dokumen = { type: LandDocumentType; uploadId: string };
type Isian = Record<"name" | "province" | "regency" | "district" | "address" | "areaHa" | "elevationM" | "soilType" | "soilPh" | "lat" | "lng" | "access" | "existingTrees", string>;

const teks = (v: unknown) => (v === null || v === undefined ? "" : String(v).replace(".", ","));
const keAngka = (s: string) => Number(s.trim().replace(",", "."));

function tanpa(o: Record<string, string>, ...kunci: string[]): Record<string, string> {
  return Object.fromEntries(Object.entries(o).filter(([k]) => !kunci.includes(k)));
}

function awal(l?: Land): Isian {
  return {
    name: l?.name ?? "",
    province: l?.province ?? "",
    regency: l?.regency ?? "",
    district: l?.district ?? "",
    address: l?.address ?? "",
    areaHa: teks(l?.areaHa),
    elevationM: teks(l?.elevationM),
    soilType: l?.soilType ?? "",
    soilPh: teks(l?.soilPh),
    lat: teks(l?.lat),
    lng: teks(l?.lng),
    access: l?.access ?? "",
    existingTrees: l?.existingTrees === null || l?.existingTrees === undefined ? "" : String(l.existingTrees),
  };
}

/** Periksa isian sebelum dikirim. Pesan menyebut sebab dan apa yang harus diisi. */
function periksa(f: Isian): Record<string, string> {
  const g: Record<string, string> = {};
  const wajib: [keyof Isian, string][] = [
    ["name", "Beri nama lahan, misalnya \"Kebun Atas\"."],
    ["province", "Isi provinsi."],
    ["regency", "Isi kabupaten atau kota."],
    ["district", "Isi kecamatan."],
    ["address", "Isi alamat atau patokan lahan."],
    ["soilType", "Isi jenis tanah, misalnya \"lempung berpasir\"."],
  ];
  for (const [k, pesan] of wajib) if (!f[k].trim()) g[k] = pesan;
  const angka = (k: keyof Isian, min: number, maks: number, kosong: string, luar: string, wajibIsi = true) => {
    if (!f[k].trim()) {
      if (wajibIsi) g[k] = kosong;
      return;
    }
    const n = keAngka(f[k]);
    if (!Number.isFinite(n)) g[k] = "Isi dengan angka saja.";
    else if (n < min || n > maks) g[k] = luar;
  };
  angka("areaHa", 0.01, 10000, "Isi luas lahan dalam hektare.", "Luas harus lebih dari 0 dan paling banyak 10.000 hektare.");
  angka("elevationM", 0, 4000, "Isi ketinggian lahan dalam meter.", "Ketinggian harus antara 0 dan 4.000 meter.");
  angka("soilPh", 3, 10, "", "pH tanah biasanya antara 3 dan 10. Kosongkan bila belum diukur.", false);
  angka("lat", -11, 6, "Isi garis lintang, atau tekan \"Pakai lokasi saya\".", "Garis lintang di Indonesia antara -11 dan 6.");
  angka("lng", 95, 141, "Isi garis bujur, atau tekan \"Pakai lokasi saya\".", "Garis bujur di Indonesia antara 95 dan 141.");
  return g;
}

export function FormLahan({ lahan }: { lahan?: Land }) {
  const segarkan = useSegarkan();
  const [id, setId] = useState<string | undefined>(lahan?.id);
  const [f, setF] = useState<Isian>(() => awal(lahan));
  const [sarana, setSarana] = useState<string[]>(lahan?.infrastructure ?? []);
  const [foto, setFoto] = useState<string[]>(lahan?.photoIds ?? []);
  const [dokumen, setDokumen] = useState<Dokumen[]>(lahan?.documents ?? []);
  const [jenisDokumen, setJenisDokumen] = useState<LandDocumentType>("SERTIFIKAT");
  const [salah, setSalah] = useState<Record<string, string>>({});
  const [galat, setGalat] = useState<string | null>(null);
  const [sibuk, setSibuk] = useState<"draf" | "ajukan" | null>(null);
  const [tanya, setTanya] = useState(false);
  const [lokasi, setLokasi] = useState<{ sibuk: boolean; pesan: string | null }>({ sibuk: false, pesan: null });

  const ubah = (k: keyof Isian) => (e: { target: { value: string } }) => {
    setF((s) => ({ ...s, [k]: e.target.value }));
    if (salah[k]) setSalah((v) => tanpa(v, k));
  };
  const atribut = (k: keyof Isian, petunjuk?: boolean) => ({
    id: `l-${k}`,
    name: k,
    value: f[k],
    onChange: ubah(k),
    "aria-invalid": salah[k] ? (true as const) : undefined,
    "aria-describedby": salah[k] ? `g-${k}` : petunjuk ? `p-${k}` : undefined,
  });
  const pesanSalah = (k: string) =>
    salah[k] ? (
      <p id={`g-${k}`} className="mt-1 text-xs font-semibold text-bahaya">
        {salah[k]}
      </p>
    ) : null;

  function sahDiKlien(): boolean {
    const g = periksa(f);
    setSalah(g);
    const pertama = Object.keys(g)[0];
    if (pertama) {
      setGalat("Masih ada isian yang perlu diperbaiki. Lihat keterangan merah di bawah isiannya.");
      document.getElementById(`l-${pertama}`)?.focus();
      return false;
    }
    setGalat(null);
    return true;
  }

  function pakaiLokasi() {
    if (!("geolocation" in navigator)) {
      setLokasi({ sibuk: false, pesan: "Peramban ini tidak bisa membaca lokasi. Isi garis lintang dan bujur dengan tangan." });
      return;
    }
    setLokasi({ sibuk: true, pesan: null });
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setF((s) => ({ ...s, lat: p.coords.latitude.toFixed(5).replace(".", ","), lng: p.coords.longitude.toFixed(5).replace(".", ",") }));
        setSalah((v) => tanpa(v, "lat", "lng"));
        setLokasi({ sibuk: false, pesan: "Lokasi terisi dari posisi Anda sekarang. Pastikan Anda sedang berada di lahan." });
      },
      () => setLokasi({ sibuk: false, pesan: "Lokasi tidak bisa dibaca. Izinkan akses lokasi di peramban, atau isi dengan tangan." }),
      { enableHighAccuracy: true, timeout: 15000 },
    );
  }

  async function simpan(ajukan: boolean) {
    if (!sahDiKlien()) return;
    setSibuk(ajukan ? "ajukan" : "draf");
    const body: Record<string, unknown> = {
      name: f.name.trim(),
      province: f.province.trim(),
      regency: f.regency.trim(),
      district: f.district.trim(),
      address: f.address.trim(),
      areaHa: keAngka(f.areaHa),
      elevationM: keAngka(f.elevationM),
      soilType: f.soilType.trim(),
      lat: keAngka(f.lat),
      lng: keAngka(f.lng),
      access: f.access.trim(),
      existingTrees: f.existingTrees.trim(),
      infrastructure: sarana,
      photoIds: foto,
      documents: dokumen,
    };
    if (f.soilPh.trim()) body.soilPh = keAngka(f.soilPh);
    const r = id ? await kirim<Land>(`lands/${id}`, { method: "PATCH", body }) : await kirim<Land>("lands", { body });
    if (!r.ok) {
      setSibuk(null);
      setTanya(false);
      setSalah(r.rincian);
      const berkas = Object.keys(r.rincian).find((k) => k.startsWith("documents") || k.startsWith("photoIds"));
      setGalat(berkas ? `${r.rincian[berkas]} Hapus berkas itu dari daftar, lalu unggah lagi.` : `Lahan belum tersimpan: ${r.pesan}`);
      return;
    }
    setId(r.data.id);
    if (!ajukan) {
      segarkan("/lahan?pesan=tersimpan");
      return;
    }
    const a = await kirim<Land>(`lands/${r.data.id}/submit`);
    if (!a.ok) {
      setSibuk(null);
      setTanya(false);
      setGalat(`Lahan sudah tersimpan sebagai draf, tetapi belum bisa diajukan: ${a.pesan}`);
      return;
    }
    segarkan("/lahan?pesan=diajukan");
  }

  const kunci = sibuk !== null;
  return (
    <Formulir
      className="space-y-8"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (sahDiKlien()) setTanya(true);
      }}
    >
      {galat ? <Pesan jenis="gagal">{galat}</Pesan> : null}

      <fieldset className="space-y-4">
        <legend className="font-display text-lg font-semibold text-daun-900">1. Lokasi</legend>
        <div>
          <label htmlFor="l-name" className="label">Nama lahan</label>
          <input {...atribut("name", true)} className="isian" maxLength={80} autoComplete="off" />
          {pesanSalah("name") ?? <p id="p-name" className="petunjuk">Nama yang mudah Anda kenali, misalnya &quot;Kebun Atas&quot;.</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="l-province" className="label">Provinsi</label>
            <input {...atribut("province")} className="isian" maxLength={60} autoComplete="address-level1" />
            {pesanSalah("province")}
          </div>
          <div>
            <label htmlFor="l-regency" className="label">Kabupaten atau kota</label>
            <input {...atribut("regency")} className="isian" maxLength={60} autoComplete="address-level2" />
            {pesanSalah("regency")}
          </div>
          <div>
            <label htmlFor="l-district" className="label">Kecamatan</label>
            <input {...atribut("district")} className="isian" maxLength={60} autoComplete="address-level3" />
            {pesanSalah("district")}
          </div>
        </div>
        <div>
          <label htmlFor="l-address" className="label">Alamat atau patokan</label>
          <textarea {...atribut("address", true)} className="isian min-h-20" maxLength={300} />
          {pesanSalah("address") ?? <p id="p-address" className="petunjuk">Desa, dusun, dan patokan terdekat supaya petugas bisa menemukan lahan.</p>}
        </div>
        <div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="l-lat" className="label">Garis lintang</label>
              <input {...atribut("lat", true)} className="isian angka" inputMode="text" autoComplete="off" />
              {pesanSalah("lat") ?? <p id="p-lat" className="petunjuk">Contoh: -6,7512</p>}
            </div>
            <div>
              <label htmlFor="l-lng" className="label">Garis bujur</label>
              <input {...atribut("lng", true)} className="isian angka" inputMode="decimal" autoComplete="off" />
              {pesanSalah("lng") ?? <p id="p-lng" className="petunjuk">Contoh: 107,2034</p>}
            </div>
          </div>
          <button type="button" className="tombol tombol-polos mt-2" onClick={pakaiLokasi} disabled={lokasi.sibuk || kunci}>
            {lokasi.sibuk ? "Membaca lokasi…" : "Pakai lokasi saya"}
          </button>
          {lokasi.pesan ? <p role="status" className="petunjuk">{lokasi.pesan}</p> : null}
        </div>
      </fieldset>

      <fieldset className="space-y-4 border-t border-garis pt-6">
        <legend className="font-display text-lg font-semibold text-daun-900">2. Kondisi lahan</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="l-areaHa" className="label">Luas (hektare)</label>
            <input {...atribut("areaHa", true)} className="isian angka" inputMode="decimal" autoComplete="off" />
            {pesanSalah("areaHa") ?? <p id="p-areaHa" className="petunjuk">1 hektare = 10.000 meter persegi. Contoh: 0,5</p>}
          </div>
          <div>
            <label htmlFor="l-elevationM" className="label">Ketinggian (meter di atas permukaan laut)</label>
            <input {...atribut("elevationM", true)} className="isian angka" inputMode="numeric" autoComplete="off" />
            {pesanSalah("elevationM") ?? <p id="p-elevationM" className="petunjuk">Menentukan jenis pohon yang cocok. Perkiraan pun boleh.</p>}
          </div>
        </div>
        <div>
          <label htmlFor="l-soilType" className="label">Jenis tanah</label>
          <input {...atribut("soilType", true)} className="isian" maxLength={80} autoComplete="off" />
          {pesanSalah("soilType") ?? <p id="p-soilType" className="petunjuk">Tulis dengan kata Anda sendiri, misalnya &quot;lempung berpasir&quot; atau &quot;tanah merah&quot;.</p>}
        </div>
        <details className="rounded-md border border-garis px-4 py-3">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold text-daun-900">Rincian tambahan (boleh dilewati)</summary>
          <div className="mt-3 space-y-4">
            <div>
              <label htmlFor="l-soilPh" className="label">pH tanah</label>
              <input {...atribut("soilPh", true)} className="isian angka sm:max-w-40" inputMode="decimal" autoComplete="off" />
              {pesanSalah("soilPh") ?? <p id="p-soilPh" className="petunjuk">Kosongkan bila belum pernah diukur.</p>}
            </div>
            <div>
              <label htmlFor="l-access" className="label">Akses ke lahan</label>
              <input {...atribut("access", true)} className="isian" maxLength={160} autoComplete="off" />
              {pesanSalah("access") ?? <p id="p-access" className="petunjuk">Misalnya &quot;jalan desa, bisa dilalui truk kecil&quot;.</p>}
            </div>
            <fieldset>
              <legend className="label">Sarana yang sudah ada</legend>
              <div className="grid gap-x-4 sm:grid-cols-2">
                {SARANA.map((s) => (
                  <label key={s} className="flex min-h-11 items-center gap-3">
                    <input
                      type="checkbox"
                      className="h-5 w-5 accent-daun-700"
                      checked={sarana.includes(s)}
                      onChange={(e) => setSarana((v) => (e.target.checked ? [...v, s] : v.filter((x) => x !== s)))}
                    />
                    {s}
                  </label>
                ))}
              </div>
            </fieldset>
            <div>
              <label htmlFor="l-existingTrees" className="label">Tanaman yang sudah ada</label>
              <input {...atribut("existingTrees", true)} className="isian" maxLength={160} autoComplete="off" />
              {pesanSalah("existingTrees") ?? <p id="p-existingTrees" className="petunjuk">Misalnya &quot;20 pohon pisang, semak&quot;. Kosongkan bila lahan kosong.</p>}
            </div>
          </div>
        </details>
      </fieldset>

      <fieldset className="space-y-5 border-t border-garis pt-6">
        <legend className="font-display text-lg font-semibold text-daun-900">3. Foto dan dokumen</legend>
        <div>
          <p className="label">Foto lahan</p>
          {foto.length ? (
            <ul aria-label="Foto lahan yang sudah diunggah" className="mb-3 flex flex-wrap gap-3">
              {foto.map((fid, n) => {
                const src = alamatBerkas(fid);
                return (
                  <li key={fid} className="w-24">
                    {src ? <img src={src} alt={`Foto lahan ${n + 1}`} className="h-24 w-24 rounded-md border border-garis object-cover" /> : <div className="grid h-24 w-24 place-items-center rounded-md border border-garis text-xs text-lumut">Foto {n + 1}</div>}
                    <button type="button" className="tombol tombol-polos mt-1 w-full px-1 text-xs" onClick={() => setFoto((v) => v.filter((x) => x !== fid))} disabled={kunci}>
                      Hapus<span className="sr-only"> foto lahan {n + 1}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
          {foto.length < MAKS_FOTO ? (
            <UnggahBerkas
              teks={foto.length ? "Tambah foto lagi" : "Pilih foto lahan"}
              terima={TERIMA_FOTO}
              visibility="PUBLIC"
              mati={kunci}
              petunjuk="Foto JPG, PNG, atau WEBP. Ambil dari beberapa sisi supaya kondisi lahan terlihat."
              onSelesai={(b) => setFoto((v) => (v.includes(b.id) ? v : [...v, b.id]))}
            />
          ) : (
            <p className="petunjuk">Sudah {MAKS_FOTO} foto. Hapus satu bila ingin mengganti.</p>
          )}
        </div>
        <div>
          <p className="label">Dokumen lahan</p>
          <p className="petunjuk mb-2">Bukti bahwa lahan ini milik Anda atau boleh Anda kelola. Hanya Anda dan admin NANDUR yang bisa melihatnya.</p>
          {dokumen.length ? (
            <ul aria-label="Dokumen yang sudah diunggah" className="mb-3 divide-y divide-garis rounded-md border border-garis">
              {dokumen.map((d) => {
                const src = alamatBerkas(d.uploadId);
                return (
                  <li key={d.uploadId} className="flex items-center justify-between gap-3 px-3 py-1">
                    {src ? <a href={src} target="_blank" rel="noreferrer" className="tautan">{label("documentType", d.type)}<span className="sr-only"> (buka di tab baru)</span></a> : <span>{label("documentType", d.type)}</span>}
                    <button type="button" className="tombol tombol-polos text-xs" onClick={() => setDokumen((v) => v.filter((x) => x.uploadId !== d.uploadId))} disabled={kunci}>
                      Hapus<span className="sr-only"> {label("documentType", d.type)}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : null}
          {dokumen.length < MAKS_DOKUMEN ? (
            <div className="grid gap-3 sm:grid-cols-[minmax(0,16rem)_1fr] sm:items-start">
              <div>
                <label htmlFor="l-jenis-dokumen" className="label">Jenis dokumen</label>
                <select id="l-jenis-dokumen" className="isian" value={jenisDokumen} onChange={(e) => setJenisDokumen(e.target.value as LandDocumentType)} disabled={kunci}>
                  {pilihan("documentType").map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div className="sm:pt-[1.6rem]">
                <UnggahBerkas
                  teks="Pilih berkas dokumen"
                  terima={TERIMA_DOKUMEN}
                  visibility="PRIVATE"
                  mati={kunci}
                  petunjuk="Foto atau PDF."
                  onSelesai={(b) => setDokumen((v) => [...v, { type: jenisDokumen, uploadId: b.id }])}
                />
              </div>
            </div>
          ) : null}
        </div>
      </fieldset>

      <div className="flex flex-col gap-3 border-t border-garis pt-6 sm:flex-row sm:items-center">
        <button type="submit" className="tombol tombol-utama min-h-12" disabled={kunci}>
          Simpan dan ajukan
        </button>
        <button type="button" className="tombol tombol-kedua min-h-12" disabled={kunci} onClick={() => void simpan(false)}>
          {sibuk === "draf" ? "Menyimpan…" : "Simpan draf"}
        </button>
        <Link href="/lahan" className="tautan sm:ml-auto">Batal, kembali ke Lahan saya</Link>
      </div>
      <p className="petunjuk">Draf bisa Anda lanjutkan kapan saja. Setelah diajukan, lahan diperiksa admin dan tidak bisa diubah sampai ada hasilnya.</p>

      <DialogKonfirmasi
        buka={tanya}
        judul="Ajukan lahan ini untuk diperiksa?"
        teksYa="Ya, simpan dan ajukan"
        sibuk={sibuk === "ajukan"}
        onYa={() => void simpan(true)}
        onTutup={() => setTanya(false)}
      >
        <p>
          <strong>{f.name.trim()}</strong> akan diperiksa admin NANDUR. Selama menunggu, data lahan tidak bisa diubah.
          Bila ada yang kurang, Anda diberi tahu alasannya dan bisa memperbaikinya.
        </p>
        {foto.length === 0 || dokumen.length === 0 ? (
          <p className="font-semibold">
            {foto.length === 0 && dokumen.length === 0 ? "Belum ada foto dan dokumen." : foto.length === 0 ? "Belum ada foto lahan." : "Belum ada dokumen lahan."}{" "}
            Lahan tanpa itu biasanya diminta dilengkapi dulu.
          </p>
        ) : null}
      </DialogKonfirmasi>
    </Formulir>
  );
}
