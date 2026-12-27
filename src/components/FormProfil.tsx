"use client";
import { useState } from "react";
import { kirim, useSegarkan } from "@/lib/klien";
import { STATIS } from "@/lib/target";
import type { User } from "@/lib/types";
import { Pesan } from "./Keadaan";

/** Nama dan nomor HP. Email dan peran tidak bisa diubah dari sini. */
export function FormProfil({ nama, hp }: { nama: string; hp: string }) {
  const segarkan = useSegarkan();
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [rincian, setRincian] = useState<Record<string, string>>({});
  const [selesai, setSelesai] = useState(false);
  return (
    <form
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        setSibuk(true);
        setGalat(null);
        setRincian({});
        setSelesai(false);
        const r = await kirim<User>("me", { method: "PATCH", body: { name: String(f.get("name") ?? "").trim(), phone: String(f.get("phone") ?? "").trim() } });
        setSibuk(false);
        if (!r.ok) {
          setGalat(Object.keys(r.rincian).length > 0 ? "Ada isian yang perlu diperbaiki." : r.pesan);
          setRincian(r.rincian);
          return;
        }
        setSelesai(true);
        segarkan();
      }}
    >
      {galat ? <Pesan jenis="gagal">{galat}</Pesan> : null}
      {selesai ? <Pesan jenis="baik">Profil tersimpan.</Pesan> : null}
      <div>
        <label htmlFor="profil-nama" className="label">Nama</label>
        <input id="profil-nama" name="name" className="isian" defaultValue={nama} required minLength={2} maxLength={80} autoComplete="name" aria-invalid={rincian.name ? true : undefined} aria-describedby={rincian.name ? "g-profil-nama" : STATIS ? "p-profil-nama" : undefined} />
        {rincian.name ? <p id="g-profil-nama" className="mt-1 text-xs font-semibold text-bahaya">{rincian.name}</p> : STATIS ? <p id="p-profil-nama" className="petunjuk">Demo: pakai nama contoh, bukan nama asli Anda.</p> : null}
      </div>
      <div>
        <label htmlFor="profil-hp" className="label">Nomor HP</label>
        <input id="profil-hp" name="phone" className="isian angka" defaultValue={hp} required inputMode="tel" autoComplete="tel" maxLength={20} aria-invalid={rincian.phone ? true : undefined} aria-describedby={rincian.phone ? "g-profil-hp" : undefined} />
        {rincian.phone ? <p id="g-profil-hp" className="mt-1 text-xs font-semibold text-bahaya">{rincian.phone}</p> : null}
      </div>
      <button type="submit" className="tombol tombol-kedua" disabled={sibuk}>
        {sibuk ? "Menyimpan…" : "Simpan profil"}
      </button>
    </form>
  );
}
