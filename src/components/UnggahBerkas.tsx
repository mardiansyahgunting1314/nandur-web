"use client";
import { useId, useRef, useState } from "react";
import { unggah } from "@/lib/klien";
import { STATIS } from "@/lib/target";

const MB = 1024 * 1024;
/** Batas ukuran: 8 MB sesuai API; pada demo statis 300 KB karena berkas tersimpan di peramban. */
const BATAS = STATIS ? 300 * 1024 : 8 * MB;
const TEKS_BATAS = STATIS ? "300 KB" : "8 MB";

export const TERIMA_FOTO = "image/jpeg,image/png,image/webp";
export const TERIMA_DOKUMEN = `${TERIMA_FOTO},application/pdf`;

export type BerkasTerunggah = { id: string; nama: string };

/**
 * Satu tombol pilih berkas yang langsung mengunggah. Keadaan "sedang mengunggah" dan "gagal"
 * tampil tepat di bawah tombol, dengan sebab dan langkah berikutnya.
 */
export function UnggahBerkas({
  teks,
  terima,
  visibility,
  petunjuk,
  mati = false,
  onSelesai,
}: {
  teks: string;
  terima: string;
  visibility: "PUBLIC" | "PRIVATE";
  petunjuk?: string;
  mati?: boolean;
  onSelesai: (b: BerkasTerunggah) => void;
}) {
  const id = useId();
  const ref = useRef<HTMLInputElement>(null);
  const [sibuk, setSibuk] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);

  async function pilih(berkas: File | undefined) {
    if (!berkas) return;
    setGalat(null);
    if (!terima.split(",").includes(berkas.type)) {
      setGalat(`Jenis berkas "${berkas.name}" tidak didukung. Pilih ${terima.includes("pdf") ? "JPG, PNG, WEBP, atau PDF" : "foto JPG, PNG, atau WEBP"}.`);
      return;
    }
    if (berkas.size > BATAS) {
      setGalat(`Berkas "${berkas.name}" terlalu besar. Paling besar ${TEKS_BATAS}; perkecil dulu, lalu pilih lagi.`);
      return;
    }
    setSibuk(berkas.name);
    const r = await unggah(berkas, visibility);
    setSibuk(null);
    if (ref.current) ref.current.value = "";
    if (!r.ok) {
      setGalat(`Berkas "${berkas.name}" gagal diunggah: ${r.rincian.file ?? r.pesan} Coba pilih lagi.`);
      return;
    }
    onSelesai({ id: r.data.id, nama: berkas.name });
  }

  return (
    <div>
      <input
        ref={ref}
        id={id}
        type="file"
        accept={terima}
        className="sr-only"
        disabled={mati || sibuk !== null}
        aria-describedby={`${id}-p`}
        onChange={(e) => void pilih(e.target.files?.[0])}
      />
      <label htmlFor={id} className="tombol tombol-kedua focus-within:outline" aria-disabled={mati || sibuk !== null ? true : undefined}>
        {sibuk ? "Sedang mengunggah…" : teks}
      </label>
      <p id={`${id}-p`} className="petunjuk">
        {petunjuk ?? `Paling besar ${TEKS_BATAS}.`}
        {STATIS ? " Versi pratinjau: berkas paling besar 300 KB dan hanya tersimpan di peramban ini. Gunakan berkas contoh." : ""}
      </p>
      {sibuk ? (
        <p role="status" className="mt-1 text-xs font-semibold text-daun-700">
          Mengunggah {sibuk}…
        </p>
      ) : null}
      {galat ? (
        <p role="alert" className="mt-1 text-xs font-semibold text-bahaya">
          {galat}
        </p>
      ) : null}
    </div>
  );
}
