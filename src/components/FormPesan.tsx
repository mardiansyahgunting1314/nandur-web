"use client";
import { Formulir } from "./Formulir";
import Link from "@/components/Taut";
import { useState } from "react";
import { kirim } from "@/lib/klien";
import { angka, rupiah } from "@/lib/format";
import { STATIS } from "@/lib/target";
import type { Order } from "@/lib/types";
import { DialogKonfirmasi } from "./DialogKonfirmasi";
import { Pesan } from "./Keadaan";

/** Total tidak dihitung di peramban: angka total berasal dari jawaban server setelah pesanan dibuat. */
export function FormPesan({ idHasil, satuan, tersedia, hargaSatuan }: { idHasil: string; satuan: string; tersedia: number; hargaSatuan: string }) {
  const [jumlah, setJumlah] = useState("");
  const [alamat, setAlamat] = useState("");
  const [buka, setBuka] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [rincian, setRincian] = useState<Record<string, string>>({});
  const [pesanan, setPesanan] = useState<Order | null>(null);

  const n = Number(jumlah);
  const galatJumlah =
    jumlah === ""
      ? null
      : !/^\d+$/.test(jumlah) || n <= 0
        ? "Isi dengan angka bulat lebih dari 0, tanpa titik atau koma."
        : n > tersedia
          ? `Paling banyak ${angka(tersedia, 2)} ${satuan}, sesuai stok yang tersedia.`
          : null;

  if (pesanan) {
    return (
      <div className="space-y-3">
        <Pesan jenis="baik">
          <p className="font-semibold">Pesanan dibuat</p>
          <p className="mt-1">
            {angka(pesanan.quantity, 2)} {satuan} dengan total <span className="angka font-semibold">{rupiah(pesanan.total)}</span>. Penjual akan mengonfirmasi pesanan Anda.
          </p>
        </Pesan>
        <Link href="/pembeli/pesanan" className="tombol tombol-utama w-full">Lihat pesanan saya</Link>
      </div>
    );
  }

  async function pesan() {
    setSibuk(true);
    setGalat(null);
    const r = await kirim<Order>("orders", { body: { listingId: idHasil, quantity: n, shippingAddress: alamat.trim() } });
    setSibuk(false);
    setBuka(false);
    if (r.ok) setPesanan(r.data);
    else {
      setGalat(r.pesan);
      setRincian(r.rincian);
    }
  }

  return (
    <Formulir
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        setGalat(null);
        setRincian({});
        if (!galatJumlah && jumlah !== "") setBuka(true);
      }}
    >
      {galat ? <Pesan jenis="gagal">{galat}</Pesan> : null}
      <div>
        <label htmlFor="jumlah" className="label">Jumlah ({satuan})</label>
        <input
          id="jumlah"
          className="isian angka"
          inputMode="numeric"
          pattern="[0-9]*"
          required
          value={jumlah}
          onChange={(e) => setJumlah(e.target.value.trim())}
          aria-invalid={galatJumlah || rincian.quantity ? true : undefined}
          aria-describedby="p-jumlah"
        />
        <p id="p-jumlah" className={`petunjuk ${galatJumlah || rincian.quantity ? "font-semibold !text-bahaya" : ""}`}>
          {galatJumlah ?? rincian.quantity ?? `Tersedia ${angka(tersedia, 2)} ${satuan}.`}
        </p>
      </div>
      <div>
        <label htmlFor="alamat" className="label">Alamat pengiriman</label>
        <textarea
          id="alamat"
          className="isian min-h-24"
          required
          minLength={10}
          maxLength={500}
          value={alamat}
          onChange={(e) => setAlamat(e.target.value)}
          aria-invalid={rincian.shippingAddress ? true : undefined}
          aria-describedby="p-alamat"
        />
        <p id="p-alamat" className={`petunjuk ${rincian.shippingAddress ? "font-semibold !text-bahaya" : ""}`}>
          {rincian.shippingAddress ?? (STATIS ? "Versi pratinjau: tulis alamat contoh, bukan alamat asli Anda." : "Tulis lengkap: jalan, desa atau kelurahan, kecamatan, kota, dan kode pos.")}
        </p>
      </div>
      <button type="submit" className="tombol tombol-utama min-h-12 w-full" disabled={Boolean(galatJumlah)}>
        Pesan sekarang
      </button>
      <p className="text-xs text-lumut">Simulasi: tidak ada uang yang berpindah saat Anda memesan.</p>
      <DialogKonfirmasi buka={buka} judul="Buat pesanan ini?" teksYa="Ya, buat pesanan" sibuk={sibuk} onYa={pesan} onTutup={() => setBuka(false)}>
        <dl className="divide-y divide-garis border-y border-garis">
          <div className="flex justify-between gap-4 py-2"><dt className="text-lumut">Jumlah</dt><dd className="angka font-semibold">{angka(n, 2)} {satuan}</dd></div>
          <div className="flex justify-between gap-4 py-2"><dt className="text-lumut">Harga</dt><dd className="angka font-semibold">{hargaSatuan} per {satuan}</dd></div>
          <div className="py-2"><dt className="text-lumut">Dikirim ke</dt><dd className="whitespace-pre-line">{alamat}</dd></div>
        </dl>
        <p>Total dihitung oleh server dan ditampilkan setelah pesanan dibuat. Ini simulasi: tidak ada uang yang berpindah.</p>
      </DialogKonfirmasi>
    </Formulir>
  );
}
