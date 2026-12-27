"use client";
import { useRouter } from "next/navigation";
import { useId, useState, type ReactNode } from "react";
import { kirim } from "@/lib/klien";
import { DialogKonfirmasi } from "./DialogKonfirmasi";

/**
 * Tombol untuk satu tindakan ke server. Bila `konfirmasi` diisi, tindakan baru berjalan setelah
 * pengguna menegaskan di dialog (wajib untuk uang, pembatalan, dan penolakan).
 * `alasan` menambah kolom teks wajib yang ikut dikirim.
 */
export function TombolAksi({
  jalur,
  body,
  teks,
  ragam = "utama",
  className = "",
  konfirmasi,
  alasan,
  setelah,
  berhasil,
}: {
  jalur: string;
  body?: Record<string, unknown>;
  teks: string;
  ragam?: "utama" | "kedua" | "bahaya" | "polos";
  className?: string;
  konfirmasi?: { judul: string; isi: ReactNode; teksYa: string; bahaya?: boolean };
  alasan?: { kunci: string; label: string; petunjuk?: string };
  /** Alamat tujuan setelah berhasil. Tanpa ini, halaman dimuat ulang datanya. */
  setelah?: string;
  berhasil?: string;
}) {
  const router = useRouter();
  const id = useId();
  const [buka, setBuka] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [selesai, setSelesai] = useState(false);
  const [isiAlasan, setIsiAlasan] = useState("");

  async function jalankan() {
    setSibuk(true);
    setGalat(null);
    const kiriman = { ...(body ?? {}), ...(alasan ? { [alasan.kunci]: isiAlasan.trim() } : {}) };
    const r = await kirim<unknown>(jalur, { body: kiriman });
    setSibuk(false);
    if (!r.ok) {
      setGalat(r.pesan);
      return;
    }
    setBuka(false);
    setSelesai(true);
    if (setelah) router.push(setelah);
    router.refresh();
  }

  const perluDialog = Boolean(konfirmasi || alasan);
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <button
        type="button"
        className={`tombol tombol-${ragam} ${className}`}
        disabled={sibuk && !perluDialog}
        onClick={() => {
          setGalat(null);
          setSelesai(false);
          if (perluDialog) setBuka(true);
          else void jalankan();
        }}
      >
        {sibuk && !perluDialog ? "Sedang diproses…" : teks}
      </button>
      {selesai && berhasil ? (
        <span role="status" className="text-xs font-semibold text-daun-700">
          {berhasil}
        </span>
      ) : null}
      {galat && !buka ? (
        <span role="alert" className="max-w-xs text-xs font-semibold text-bahaya">
          {galat}
        </span>
      ) : null}
      {perluDialog ? (
        <DialogKonfirmasi
          buka={buka}
          judul={konfirmasi?.judul ?? teks}
          teksYa={konfirmasi?.teksYa ?? teks}
          bahaya={konfirmasi?.bahaya ?? ragam === "bahaya"}
          sibuk={sibuk}
          yaMati={alasan ? isiAlasan.trim().length < 5 : false}
          onYa={jalankan}
          onTutup={() => setBuka(false)}
        >
          {konfirmasi?.isi}
          {alasan ? (
            <div>
              <label htmlFor={id} className="label">
                {alasan.label}
              </label>
              <textarea
                id={id}
                className="isian min-h-24"
                value={isiAlasan}
                onChange={(e) => setIsiAlasan(e.target.value)}
                maxLength={500}
                required
                aria-describedby={`${id}-p`}
              />
              <p id={`${id}-p`} className="petunjuk">
                {alasan.petunjuk ?? "Wajib diisi, minimal 5 huruf. Alasan ini dibaca oleh orang yang bersangkutan."}
              </p>
            </div>
          ) : null}
          {galat ? (
            <p role="alert" className="rounded-md border border-bahaya bg-bahaya-100 px-3 py-2 font-semibold text-bahaya">
              {galat}
            </p>
          ) : null}
        </DialogKonfirmasi>
      ) : null}
    </span>
  );
}
