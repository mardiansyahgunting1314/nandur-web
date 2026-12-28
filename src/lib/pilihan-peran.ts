import type { Role } from "./types";

/**
 * Pilihan di beranda dan langkah 1 pendaftaran. Pemilik lahan dan petani/pekerja memakai jenis akun
 * yang sama (FARMER), karena pemilik lahan boleh juga mengerjakan budidaya; bedanya hanya halaman pertama.
 */
export const PILIHAN_PERAN = [
  {
    kode: "penanam",
    role: "INVESTOR",
    nama: "Penanam / Pemodal",
    isi: "Punya modal, tetapi tidak punya waktu merawat pohon.",
    aksi: "Daftar sebagai penanam",
  },
  {
    kode: "pemilik-lahan",
    role: "FARMER",
    nama: "Pemilik Lahan",
    isi: "Punya lahan yang siap ditanami dan ingin bermitra.",
    aksi: "Daftar sebagai pemilik lahan",
    tujuan: "/lahan",
  },
  {
    kode: "petani",
    role: "FARMER",
    nama: "Petani / Pekerja Pertanian",
    isi: "Perorangan atau kelompok yang mengerjakan budidaya di kebun.",
    aksi: "Daftar sebagai petani",
  },
  {
    kode: "pembeli",
    role: "BUYER",
    nama: "Pembeli",
    isi: "Mencari pasokan buah atau kayu yang jelas asal kebunnya.",
    aksi: "Daftar sebagai pembeli",
  },
] as const satisfies readonly { kode: string; role: Role; nama: string; isi: string; aksi: string; tujuan?: string }[];

export type KodePeran = (typeof PILIHAN_PERAN)[number]["kode"];

/** Membaca ?peran=. Nilai lama (INVESTOR, FARMER, BUYER) tetap diterima. */
export function kodePeran(nilai: string | undefined): KodePeran {
  return (PILIHAN_PERAN.find((p) => p.kode === nilai) ?? PILIHAN_PERAN.findLast((p) => p.role === nilai) ?? PILIHAN_PERAN[0]).kode;
}
