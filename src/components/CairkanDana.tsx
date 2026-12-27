"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { kirim } from "@/lib/klien";
import { DialogKonfirmasi } from "./DialogKonfirmasi";

const TAHAP = [
  { value: "PLANTING", nama: "Tahap tanam", porsi: "40% dari biaya pohon dan perawatan", syarat: "Perlu laporan penanaman yang disetujui." },
  { value: "GROWING", nama: "Tahap tumbuh", porsi: "30%", syarat: "Perlu laporan pemupukan atau perawatan yang disetujui." },
  { value: "PRE_HARVEST", nama: "Menjelang panen", porsi: "30%", syarat: "Perlu laporan pengukuran yang disetujui, dan pohon sedang tumbuh atau sudah panen." },
];

/** Pencairan dana titipan ke petani. Selalu lewat konfirmasi; jumlah dihitung dan diperiksa server. */
export function CairkanDana({ idInvestasi, kode, petani, sisaDana }: { idInvestasi: string; kode: string; petani: string; sisaDana: string }) {
  const router = useRouter();
  const [buka, setBuka] = useState(false);
  const [tahap, setTahap] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [berhasil, setBerhasil] = useState<string | null>(null);
  const dipilih = TAHAP.find((t) => t.value === tahap);

  async function cairkan() {
    setSibuk(true);
    setGalat(null);
    const r = await kirim(`admin/investments/${idInvestasi}/release`, { body: { milestone: tahap } });
    setSibuk(false);
    if (!r.ok) {
      setGalat(r.pesan);
      return;
    }
    setBuka(false);
    setBerhasil(`${dipilih?.nama ?? "Dana"} untuk ${kode} sudah dicairkan.`);
    setTahap("");
    router.refresh();
  }

  return (
    <div>
      <button type="button" className="tombol tombol-kedua" onClick={() => { setGalat(null); setBerhasil(null); setBuka(true); }}>
        Cairkan dana ke petani
      </button>
      {berhasil ? <p role="status" className="mt-1 text-xs font-semibold text-daun-700">{berhasil}</p> : null}
      <DialogKonfirmasi
        buka={buka}
        judul={`Cairkan dana titipan ${kode}`}
        teksYa={dipilih ? `Ya, cairkan ${dipilih.nama.toLowerCase()}` : "Pilih tahap dulu"}
        sibuk={sibuk}
        yaMati={!dipilih}
        onYa={cairkan}
        onTutup={() => setBuka(false)}
      >
        <p>Dana berpindah dari dana titipan penanam ke <strong>{petani}</strong>. Sisa dana titipan saat ini <strong className="angka">{sisaDana}</strong>. Pencairan tidak bisa diurungkan, dan tiap tahap hanya bisa dicairkan sekali.</p>
        <fieldset>
          <legend className="label">Tahap yang dicairkan</legend>
          <div className="grid gap-2">
            {TAHAP.map((t) => (
              <label key={t.value} className="flex cursor-pointer items-start gap-3 rounded-md border border-[#8a9a90] p-3 has-[:checked]:border-daun-700 has-[:checked]:bg-daun-100 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-kunyit-500">
                <input type="radio" name={`tahap-${idInvestasi}`} value={t.value} checked={tahap === t.value} onChange={() => setTahap(t.value)} className="mt-1 h-4 w-4 accent-daun-700" />
                <span>
                  <span className="block font-semibold">{t.nama} · {t.porsi}</span>
                  <span className="block text-xs text-lumut">{t.syarat}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {galat ? <p role="alert" className="rounded-md border border-bahaya bg-bahaya-100 px-3 py-2 font-semibold text-bahaya">Belum bisa dicairkan: {galat}</p> : null}
      </DialogKonfirmasi>
    </div>
  );
}
