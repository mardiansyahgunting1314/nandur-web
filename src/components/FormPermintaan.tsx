"use client";
import { Formulir } from "./Formulir";
import { useState } from "react";
import { rupiah } from "@/lib/format";
import { kirim, useSegarkan } from "@/lib/klien";
import { pilihan } from "@/lib/labels";
import { STATIS } from "@/lib/target";
import type { Demand, DemandType } from "@/lib/types";
import { Pesan } from "./Keadaan";

const JENIS: { value: DemandType; nama: string; isi: string }[] = [
  { value: "ONE_TIME", nama: "Sekali beli", isi: "Saya butuh satu kali saja." },
  { value: "REGULAR", nama: "Rutin", isi: "Saya butuh berulang, misalnya tiap bulan." },
];

/** Pembeli menulis apa yang dicari. Petani melihatnya dan bisa menawarkan hasil panen yang cocok. */
export function FormPermintaan() {
  const segarkan = useSegarkan();
  const [jenis, setJenis] = useState<DemandType>("ONE_TIME");
  const [harga, setHarga] = useState("");
  const [satuan, setSatuan] = useState("kg");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [rincian, setRincian] = useState<Record<string, string>>({});
  const [selesai, setSelesai] = useState(false);

  const angkaHarga = /^\d+$/.test(harga) ? Number(harga) : null;
  const salah = (k: string) =>
    rincian[k] ? (
      <p id={`g-${k}`} className="mt-1 text-xs font-semibold text-bahaya">
        {rincian[k]}
      </p>
    ) : null;
  const atribut = (k: string, petunjuk?: string) => ({
    "aria-invalid": rincian[k] ? (true as const) : undefined,
    "aria-describedby": rincian[k] ? `g-${k}` : petunjuk,
  });

  return (
    <Formulir
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        const volume = Number(String(f.get("volume") ?? "").replace(",", "."));
        setGalat(null);
        setRincian({});
        setSelesai(false);
        if (!Number.isFinite(volume) || volume <= 0) {
          setRincian({ volume: "Isi jumlah dengan angka lebih dari 0." });
          return;
        }
        if (angkaHarga === null || angkaHarga < 1) {
          setRincian({ targetPrice: "Isi harga dengan angka bulat tanpa titik, misalnya 22000." });
          return;
        }
        setSibuk(true);
        const r = await kirim<Demand>("demands", {
          body: {
            type: jenis,
            commodity: String(f.get("commodity") ?? "").trim(),
            productType: f.get("productType"),
            volume,
            unit: satuan.trim(),
            ...(jenis === "REGULAR" ? { intensity: String(f.get("intensity") ?? "").trim() } : {}),
            targetPrice: angkaHarga,
            specification: String(f.get("specification") ?? "").trim(),
          },
        });
        setSibuk(false);
        if (!r.ok) {
          setGalat(Object.keys(r.rincian).length > 0 ? "Ada isian yang perlu diperbaiki. Lihat keterangan di bawah kolomnya." : r.pesan);
          setRincian(r.rincian);
          return;
        }
        form.reset();
        setHarga("");
        setSatuan("kg");
        setJenis("ONE_TIME");
        setSelesai(true);
        segarkan();
      }}
    >
      {galat ? <Pesan jenis="gagal">{galat}</Pesan> : null}
      {selesai ? <Pesan jenis="baik">Permintaan dibuat. Cultivator Online sekarang bisa melihatnya.</Pesan> : null}

      <div>
        <label htmlFor="commodity" className="label">Apa yang Anda cari?</label>
        <input id="commodity" name="commodity" className="isian" required maxLength={80} placeholder="Misalnya: Alpukat mentega" {...atribut("commodity")} />
        {salah("commodity")}
      </div>

      <div>
        <label htmlFor="productType" className="label">Jenis hasil</label>
        <select id="productType" name="productType" className="isian" defaultValue="BUAH" {...atribut("productType")}>
          {pilihan("productType").map((p) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>
        {salah("productType")}
      </div>

      <fieldset>
        <legend className="label">Seberapa sering?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {JENIS.map((j) => (
            <label key={j.value} className={`flex cursor-pointer items-start gap-3 rounded-md border p-3 ${jenis === j.value ? "border-daun-700 bg-daun-100" : "border-lumut bg-putih"}`}>
              <input type="radio" name="type" value={j.value} checked={jenis === j.value} onChange={() => setJenis(j.value)} className="mt-1 h-4 w-4 accent-daun-700" />
              <span>
                <span className="block font-semibold">{j.nama}</span>
                <span className="block text-sm text-lumut">{j.isi}</span>
              </span>
            </label>
          ))}
        </div>
        {salah("type")}
      </fieldset>

      {jenis === "REGULAR" ? (
        <div>
          <label htmlFor="intensity" className="label">Tiap kapan?</label>
          <input id="intensity" name="intensity" className="isian" required maxLength={60} placeholder="Misalnya: Setiap bulan" {...atribut("intensity")} />
          {salah("intensity")}
        </div>
      ) : null}

      <div className="grid grid-cols-[1fr_7rem] gap-3">
        <div>
          <label htmlFor="volume" className="label">Jumlah</label>
          <input id="volume" name="volume" className="isian angka" inputMode="decimal" required placeholder="200" {...atribut("volume")} />
          {salah("volume")}
        </div>
        <div>
          <label htmlFor="unit" className="label">Satuan</label>
          <input id="unit" name="unit" className="isian" required maxLength={12} value={satuan} onChange={(e) => setSatuan(e.target.value)} {...atribut("unit", "p-unit")} />
          {salah("unit")}
        </div>
        <p id="p-unit" className="petunjuk col-span-2 !mt-0">Satuan misalnya kg, ton, atau m³.</p>
      </div>

      <div>
        <label htmlFor="targetPrice" className="label">Harga yang Anda harapkan, per {satuan.trim() || "satuan"}</label>
        <input
          id="targetPrice"
          name="targetPrice"
          className="isian angka"
          inputMode="numeric"
          pattern="[0-9]*"
          required
          placeholder="22000"
          value={harga}
          onChange={(e) => setHarga(e.target.value.replace(/[^\d]/g, "").slice(0, 12))}
          {...atribut("targetPrice", "p-harga")}
        />
        {salah("targetPrice") ?? (
          <p id="p-harga" className="petunjuk">
            {angkaHarga ? <>Terbaca sebagai <strong className="angka text-tinta">{rupiah(angkaHarga)}</strong> per {satuan.trim() || "satuan"}.</> : "Tulis angka saja, tanpa titik atau Rp."}
          </p>
        )}
      </div>

      <div>
        <label htmlFor="specification" className="label">Ciri yang Anda inginkan (boleh kosong)</label>
        <textarea id="specification" name="specification" className="isian min-h-20" maxLength={500} placeholder="Misalnya: berat 300 sampai 500 gram per buah" {...atribut("specification", "p-spek")} />
        {salah("specification") ?? (
          <p id="p-spek" className="petunjuk">
            {STATIS ? "Versi pratinjau: jangan tulis nama, nomor HP, atau alamat asli." : "Ukuran, mutu, atau cara kirim. Jangan tulis nomor HP di sini."}
          </p>
        )}
      </div>

      <button type="submit" className="tombol tombol-utama min-h-12 w-full" disabled={sibuk}>
        {sibuk ? "Sedang mengirim…" : "Buat permintaan"}
      </button>
    </Formulir>
  );
}
