"use client";
import { Formulir } from "./Formulir";
import { useState } from "react";
import { kirim } from "@/lib/klien";
import { IsianSandi } from "./IsianSandi";
import { Pesan } from "./Keadaan";
import { SyaratSandi, sandiLayak } from "./SyaratSandi";

const PESAN_DEMO = "Kata sandi akun bersama ini tidak bisa diubah. Daftar akun sendiri untuk memakai fitur ini.";

export function FormGantiSandi() {
  const [lama, setLama] = useState("");
  const [baru, setBaru] = useState("");
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [galatLama, setGalatLama] = useState<string | undefined>();
  const [galatBaru, setGalatBaru] = useState<string | undefined>();
  const [selesai, setSelesai] = useState(false);

  return (
    <Formulir
      className="space-y-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setGalat(null);
        setGalatLama(undefined);
        setGalatBaru(undefined);
        setSelesai(false);
        if (!sandiLayak(baru)) {
          setGalatBaru("Kata sandi baru belum memenuhi syarat di bawah.");
          return;
        }
        if (baru === lama) {
          setGalatBaru("Kata sandi baru harus berbeda dari yang sekarang.");
          return;
        }
        setSibuk(true);
        const r = await kirim<undefined>("auth/change-password", { body: { currentPassword: lama, newPassword: baru } });
        setSibuk(false);
        if (r.ok) {
          setLama("");
          setBaru("");
          setSelesai(true);
          return;
        }
        if (r.kode === "WRONG_PASSWORD") setGalatLama("Kata sandi sekarang tidak cocok. Periksa lagi, lalu coba sekali lagi.");
        else if (r.kode === "DEMO_ACCOUNT") setGalat(PESAN_DEMO);
        else if (r.rincian.newPassword) setGalatBaru(r.rincian.newPassword);
        else if (r.rincian.currentPassword) setGalatLama(r.rincian.currentPassword);
        else setGalat(r.pesan);
      }}
    >
      {galat ? <Pesan jenis="gagal">{galat}</Pesan> : null}
      {selesai ? <Pesan jenis="baik">Kata sandi sudah diganti. Pakai kata sandi baru saat masuk berikutnya.</Pesan> : null}
      <IsianSandi id="sandi-lama" name="currentPassword" label="Kata sandi sekarang" autoComplete="current-password" value={lama} onChange={setLama} galat={galatLama} />
      <IsianSandi id="sandi-baru" name="newPassword" label="Kata sandi baru" autoComplete="new-password" value={baru} onChange={setBaru} galat={galatBaru} />
      <SyaratSandi nilai={baru} />
      <button type="submit" className="tombol tombol-kedua" disabled={sibuk || lama.length === 0 || baru.length === 0}>
        {sibuk ? "Mengganti…" : "Ganti kata sandi"}
      </button>
    </Formulir>
  );
}
