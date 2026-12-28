"use client";
import { Formulir } from "./Formulir";
import { useState } from "react";
import { kirim, useSegarkan } from "@/lib/klien";
import type { Preferensi } from "@/lib/types";
import { Pesan } from "./Keadaan";

const SAKLAR: { kunci: keyof Preferensi; judul: string; isi: string }[] = [
  { kunci: "reports", judul: "Laporan kebun", isi: "Laporan baru dari Cultivator Online, hasil tinjauan, dan tugas kebun." },
  { kunci: "funds", judul: "Dana dan bagi hasil", isi: "Pembayaran tercatat, pencairan dana, dan bagi hasil panen." },
  { kunci: "market", judul: "Pasar dan pesanan", isi: "Pesanan baru, perubahan status pesanan, dan permintaan pembeli." },
];

/** Tiga saklar notifikasi. Tombol simpan hanya aktif bila ada perubahan. */
export function FormNotifikasi({ awal }: { awal: Preferensi }) {
  const segarkan = useSegarkan();
  const [nilai, setNilai] = useState(awal);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [selesai, setSelesai] = useState(false);
  const berubah = SAKLAR.some((s) => nilai[s.kunci] !== awal[s.kunci]);
  return (
    <Formulir
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setSibuk(true);
        setGalat(null);
        setSelesai(false);
        const r = await kirim<Preferensi>("me/preferences", { method: "PATCH", body: nilai });
        setSibuk(false);
        if (!r.ok) {
          setGalat(r.pesan);
          return;
        }
        setSelesai(true);
        segarkan();
      }}
    >
      {galat ? <Pesan jenis="gagal">{galat}</Pesan> : null}
      {selesai ? <Pesan jenis="baik">Pengaturan notifikasi tersimpan.</Pesan> : null}
      <ul className="divide-y divide-garis border-y border-garis">
        {SAKLAR.map((s) => (
          <li key={s.kunci} className="flex items-center justify-between gap-4 py-3">
            <div className="min-w-0">
              <p id={`n-${s.kunci}`} className="font-semibold">{s.judul}</p>
              <p id={`nk-${s.kunci}`} className="text-sm text-lumut">{s.isi}</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={nilai[s.kunci]}
              aria-labelledby={`n-${s.kunci}`}
              aria-describedby={`nk-${s.kunci}`}
              onClick={() => {
                setSelesai(false);
                setNilai((n) => ({ ...n, [s.kunci]: !n[s.kunci] }));
              }}
              className={`relative h-8 w-14 flex-none rounded-full border-2 transition-colors ${nilai[s.kunci] ? "border-daun-700 bg-daun-700" : "border-lumut bg-putih"}`}
            >
              <span aria-hidden className={`absolute top-0.5 h-6 w-6 rounded-full transition-[left] ${nilai[s.kunci] ? "left-[1.6rem] bg-putih" : "left-0.5 bg-lumut"}`} />
              <span className="sr-only">{nilai[s.kunci] ? "Menyala" : "Mati"}</span>
            </button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-3">
        <button type="submit" className="tombol tombol-utama" disabled={sibuk || !berubah}>
          {sibuk ? "Menyimpan…" : "Simpan perubahan"}
        </button>
        {berubah ? null : <span className="text-xs text-lumut">Belum ada perubahan.</span>}
      </div>
    </Formulir>
  );
}
