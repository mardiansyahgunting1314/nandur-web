"use client";
import { useState } from "react";
import { tanggalJam } from "@/lib/format";
import { kirim, useSegarkan } from "@/lib/klien";
import type { SesiPerangkat } from "@/lib/types";
import { DialogKonfirmasi } from "./DialogKonfirmasi";
import { Pesan } from "./Keadaan";

/** Daftar sesi masuk. Perangkat ini ditandai dan tidak bisa dikeluarkan dari sini (pakai Keluar di menu akun). */
export function DaftarPerangkat({ sesi, bersama }: { sesi: SesiPerangkat[]; bersama: boolean }) {
  const segarkan = useSegarkan();
  const [sibuk, setSibuk] = useState<string | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [selesai, setSelesai] = useState<string | null>(null);
  const [tanya, setTanya] = useState(false);
  const lain = sesi.filter((s) => !s.current);

  async function jalankan(kunci: string, jalur: string, method: "POST" | "DELETE", pesan: string) {
    setSibuk(kunci);
    setGalat(null);
    setSelesai(null);
    const r = await kirim<undefined>(jalur, { method });
    setSibuk(null);
    if (!r.ok) {
      setGalat(r.kode === "DEMO_ACCOUNT" ? "Perangkat lain pada akun bersama ini tidak bisa dikeluarkan." : r.kode === "NOT_FOUND" ? "Perangkat itu sudah keluar." : r.pesan);
      if (r.kode === "NOT_FOUND") segarkan();
      return;
    }
    setSelesai(pesan);
    segarkan();
  }

  return (
    <div className="space-y-4">
      {galat ? <Pesan jenis="gagal">{galat}</Pesan> : null}
      {selesai ? <Pesan jenis="baik">{selesai}</Pesan> : null}
      <ul aria-label="Perangkat yang sedang masuk" className="divide-y divide-garis border-y border-garis">
        {sesi.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
            <div className="min-w-0">
              <p className="font-semibold">
                {s.device}
                {s.current ? <span className="ml-2 rounded-full bg-daun-100 px-2 py-0.5 text-xs font-semibold text-daun-900">Perangkat ini</span> : null}
              </p>
              <p className="text-xs text-lumut">
                Masuk {tanggalJam(s.createdAt)} · terakhir dipakai {tanggalJam(s.lastUsedAt)}
              </p>
            </div>
            {s.current || bersama ? null : (
              <button
                type="button"
                className="tombol tombol-kedua"
                disabled={sibuk !== null}
                aria-label={`Keluarkan ${s.device}, masuk ${tanggalJam(s.createdAt)}`}
                onClick={() => void jalankan(s.id, `me/sessions/${s.id}`, "DELETE", `${s.device} sudah dikeluarkan.`)}
              >
                {sibuk === s.id ? "Mengeluarkan…" : "Keluarkan"}
              </button>
            )}
          </li>
        ))}
      </ul>
      {bersama ? (
        <p className="text-sm text-lumut">Akun bersama hanya menampilkan perangkat ini.</p>
      ) : lain.length === 0 ? (
        <p className="text-sm text-lumut">Tidak ada perangkat lain yang sedang masuk.</p>
      ) : (
        <button type="button" className="tombol tombol-bahaya" disabled={sibuk !== null} onClick={() => setTanya(true)}>
          Keluarkan semua perangkat lain
        </button>
      )}
      <DialogKonfirmasi
        buka={tanya}
        judul="Keluarkan semua perangkat lain?"
        teksYa="Ya, keluarkan"
        bahaya
        sibuk={sibuk === "semua"}
        onTutup={() => setTanya(false)}
        onYa={async () => {
          await jalankan("semua", "me/sessions/revoke-others", "POST", "Semua perangkat lain sudah dikeluarkan.");
          setTanya(false);
        }}
      >
        <p>{lain.length} perangkat lain akan diminta masuk lagi. Perangkat ini tetap masuk.</p>
      </DialogKonfirmasi>
    </div>
  );
}
