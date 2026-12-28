"use client";
import { Formulir } from "./Formulir";
import { useRef, useState } from "react";
import { kirim, unggah, useSegarkan } from "@/lib/klien";
import { STATIS } from "@/lib/target";
import type { User } from "@/lib/types";
import { Avatar } from "./Avatar";
import { Pesan } from "./Keadaan";

/** Foto profil dikecilkan di peramban (sisi terpanjang 256 px, dipotong persegi) sebelum diunggah. */
async function kecilkan(file: File): Promise<File> {
  const gambar = await createImageBitmap(file);
  const sisi = Math.min(gambar.width, gambar.height);
  const kanvas = document.createElement("canvas");
  kanvas.width = 256;
  kanvas.height = 256;
  const ctx = kanvas.getContext("2d");
  if (!ctx) throw new Error("kanvas");
  ctx.drawImage(gambar, (gambar.width - sisi) / 2, (gambar.height - sisi) / 2, sisi, sisi, 0, 0, 256, 256);
  const blob = await new Promise<Blob | null>((selesai) => kanvas.toBlob(selesai, "image/jpeg", 0.82));
  if (!blob) throw new Error("kanvas");
  return new File([blob], "foto-profil.jpg", { type: "image/jpeg" });
}

/** Foto, nama, nomor HP, dan alamat. Tombol simpan hanya aktif bila ada perubahan. */
export function FormProfil({ user }: { user: User }) {
  const segarkan = useSegarkan();
  const pilih = useRef<HTMLInputElement>(null);
  const [nama, setNama] = useState(user.name);
  const [hp, setHp] = useState(user.phone);
  const [alamat, setAlamat] = useState(user.address ?? "");
  const [sibuk, setSibuk] = useState<"simpan" | "foto" | null>(null);
  const [galat, setGalat] = useState<string | null>(null);
  const [galatFoto, setGalatFoto] = useState<string | null>(null);
  const [rincian, setRincian] = useState<Record<string, string>>({});
  const [selesai, setSelesai] = useState<string | null>(null);
  const berubah = nama.trim() !== user.name || hp.trim() !== user.phone || alamat.trim() !== (user.address ?? "");

  async function gantiFoto(file: File | undefined) {
    if (!file) return;
    setGalatFoto(null);
    setSelesai(null);
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) {
      setGalatFoto("Pakai foto JPG, PNG, atau WEBP.");
      return;
    }
    setSibuk("foto");
    try {
      const kecil = await kecilkan(file);
      const u = await unggah(kecil, "PUBLIC");
      if (!u.ok) {
        setGalatFoto(u.pesan);
        return;
      }
      const r = await kirim<User>("me", { method: "PATCH", body: { avatarUploadId: u.data.id } });
      if (!r.ok) {
        setGalatFoto(r.rincian.avatarUploadId ?? r.pesan);
        return;
      }
      setSelesai("Foto profil diganti.");
      segarkan();
    } catch {
      setGalatFoto("Foto ini tidak bisa dibaca. Pilih foto lain.");
    } finally {
      setSibuk(null);
      if (pilih.current) pilih.current.value = "";
    }
  }

  async function hapusFoto() {
    setGalatFoto(null);
    setSelesai(null);
    setSibuk("foto");
    const r = await kirim<User>("me", { method: "PATCH", body: { avatarUploadId: null } });
    setSibuk(null);
    if (!r.ok) {
      setGalatFoto(r.pesan);
      return;
    }
    setSelesai("Foto profil dihapus.");
    segarkan();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar nama={user.name} url={user.avatarUrl} ukuran={72} />
        <div className="min-w-0">
          <p className="label !mb-1">Foto profil</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="tombol tombol-kedua" disabled={sibuk !== null} onClick={() => pilih.current?.click()}>
              {sibuk === "foto" ? "Memproses…" : user.avatarUrl ? "Ganti foto" : "Unggah foto"}
            </button>
            {user.avatarUrl ? (
              <button type="button" className="tombol tombol-kedua" disabled={sibuk !== null} onClick={hapusFoto}>
                Hapus foto
              </button>
            ) : null}
          </div>
          <input ref={pilih} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} aria-label="Pilih foto profil" onChange={(e) => void gantiFoto(e.target.files?.[0])} />
          <p className="petunjuk">JPG, PNG, atau WEBP. Foto dipotong persegi dan dikecilkan otomatis.{STATIS ? " Versi pratinjau: gunakan foto contoh." : ""}</p>
          {galatFoto ? <p role="alert" className="mt-1 text-xs font-semibold text-bahaya">{galatFoto}</p> : null}
        </div>
      </div>
      <Formulir
        className="space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setSibuk("simpan");
          setGalat(null);
          setRincian({});
          setSelesai(null);
          const r = await kirim<User>("me", { method: "PATCH", body: { name: nama.trim(), phone: hp.trim(), address: alamat.trim() === "" ? null : alamat.trim() } });
          setSibuk(null);
          if (!r.ok) {
            setGalat(Object.keys(r.rincian).length > 0 ? "Ada isian yang perlu diperbaiki." : r.pesan);
            setRincian(r.rincian);
            return;
          }
          setSelesai("Profil tersimpan.");
          segarkan();
        }}
      >
        {galat ? <Pesan jenis="gagal">{galat}</Pesan> : null}
        {selesai ? <Pesan jenis="baik">{selesai}</Pesan> : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="profil-nama" className="label">Nama</label>
            <input id="profil-nama" name="name" className="isian" value={nama} onChange={(e) => setNama(e.target.value)} required minLength={2} maxLength={80} autoComplete="name" aria-invalid={rincian.name ? true : undefined} aria-describedby={rincian.name ? "g-profil-nama" : undefined} />
            {rincian.name ? <p id="g-profil-nama" className="mt-1 text-xs font-semibold text-bahaya">{rincian.name}</p> : null}
          </div>
          <div>
            <label htmlFor="profil-hp" className="label">Nomor HP</label>
            <input id="profil-hp" name="phone" className="isian angka" value={hp} onChange={(e) => setHp(e.target.value)} required inputMode="tel" autoComplete="tel" maxLength={20} aria-invalid={rincian.phone ? true : undefined} aria-describedby={rincian.phone ? "g-profil-hp" : undefined} />
            {rincian.phone ? <p id="g-profil-hp" className="mt-1 text-xs font-semibold text-bahaya">{rincian.phone}</p> : null}
          </div>
        </div>
        <div>
          <label htmlFor="profil-alamat" className="label">Alamat (boleh kosong)</label>
          <textarea id="profil-alamat" name="address" className="isian min-h-24 py-3" value={alamat} onChange={(e) => setAlamat(e.target.value)} maxLength={300} autoComplete="street-address" aria-invalid={rincian.address ? true : undefined} aria-describedby={rincian.address ? "g-profil-alamat" : "p-profil-alamat"} />
          {rincian.address ? (
            <p id="g-profil-alamat" className="mt-1 text-xs font-semibold text-bahaya">{rincian.address}</p>
          ) : (
            <p id="p-profil-alamat" className="petunjuk">{STATIS ? "Versi pratinjau: gunakan alamat contoh." : "Dipakai untuk pengiriman dan surat-menyurat."}</p>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="tombol tombol-utama" disabled={sibuk !== null || !berubah}>
            {sibuk === "simpan" ? "Menyimpan…" : "Simpan perubahan"}
          </button>
          {berubah ? null : <span className="text-xs text-lumut">Belum ada perubahan.</span>}
        </div>
      </Formulir>
    </div>
  );
}
