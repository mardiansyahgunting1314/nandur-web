"use client";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { kirim } from "@/lib/klien";
import { DialogKonfirmasi } from "./DialogKonfirmasi";

/** Tinjauan laporan petani: setujui, atau minta perbaikan dengan alasan wajib. */
export function TinjauLaporan({ idLaporan, kegiatan }: { idLaporan: string; kegiatan: string }) {
  const router = useRouter();
  const id = useId();
  const [mode, setMode] = useState<"setuju" | "perbaiki" | null>(null);
  const [catatan, setCatatan] = useState("");
  const [saran, setSaran] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);

  async function kirimTinjauan() {
    setSibuk(true);
    setGalat(null);
    const body =
      mode === "setuju"
        ? { status: "APPROVED", ...(catatan.trim() ? { reviewNote: catatan.trim() } : {}), ...(saran.trim() ? { recommendation: saran.trim() } : {}) }
        : { status: "NEEDS_REVISION", reviewNote: catatan.trim(), ...(saran.trim() ? { recommendation: saran.trim() } : {}) };
    const r = await kirim(`admin/reports/${idLaporan}/review`, { body });
    setSibuk(false);
    if (!r.ok) {
      setGalat(r.pesan);
      return;
    }
    setMode(null);
    router.refresh();
  }

  const buka = (m: "setuju" | "perbaiki") => {
    setGalat(null);
    setCatatan("");
    setMode(m);
  };

  return (
    <div className="flex flex-wrap gap-3">
      <button type="button" className="tombol tombol-utama" onClick={() => buka("setuju")}>Setujui laporan</button>
      <button type="button" className="tombol tombol-bahaya" onClick={() => buka("perbaiki")}>Minta perbaikan</button>
      <DialogKonfirmasi
        buka={mode !== null}
        judul={mode === "perbaiki" ? "Minta petani memperbaiki laporan?" : "Setujui laporan ini?"}
        teksYa={mode === "perbaiki" ? "Kirim permintaan perbaikan" : "Ya, setujui"}
        bahaya={mode === "perbaiki"}
        sibuk={sibuk}
        yaMati={mode === "perbaiki" && catatan.trim().length < 5}
        onYa={kirimTinjauan}
        onTutup={() => setMode(null)}
      >
        {mode === "perbaiki" ? (
          <p>Laporan {kegiatan.toLowerCase()} dikembalikan ke petani. Tulis dengan jelas apa yang kurang supaya bisa langsung diperbaiki.</p>
        ) : (
          <p>Laporan {kegiatan.toLowerCase()} yang disetujui terlihat oleh penanam dan menjadi syarat pencairan dana tahap terkait.</p>
        )}
        <div>
          <label htmlFor={`${id}-c`} className="label">{mode === "perbaiki" ? "Apa yang perlu diperbaiki? (wajib)" : "Catatan untuk petani (boleh kosong)"}</label>
          <textarea id={`${id}-c`} className="isian min-h-20" maxLength={500} value={catatan} onChange={(e) => setCatatan(e.target.value)} required={mode === "perbaiki"} />
          {mode === "perbaiki" ? <p className="petunjuk">Minimal 5 huruf. Contoh: foto buram, ambil ulang dari jarak dua langkah.</p> : null}
        </div>
        <div>
          <label htmlFor={`${id}-s`} className="label">Saran perawatan (boleh kosong)</label>
          <textarea id={`${id}-s`} className="isian min-h-20" maxLength={500} value={saran} onChange={(e) => setSaran(e.target.value)} />
          <p className="petunjuk">Saran ini juga dibaca penanam.</p>
        </div>
        {galat ? <p role="alert" className="rounded-md border border-bahaya bg-bahaya-100 px-3 py-2 font-semibold text-bahaya">{galat}</p> : null}
      </DialogKonfirmasi>
    </div>
  );
}
