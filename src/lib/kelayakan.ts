// Indikator kelayakan untuk ringkasan penanam. Semuanya perkiraan dari proyeksi paket, bukan catatan uang.
// Model: setiap investasi dibayar penuh di awal (tahun 0), lalu bagian penanam diterima sekali di akhir masa tanam.

import type { Investment, Task } from "./types";
import { label } from "./labels";

/** Tingkat diskonto per tahun untuk NPV dan indeks keuntungan. Asumsi NANDUR, ditampilkan ke penanam. */
export const DISKONTO = 0.1;

const BULAN_MS = 30.44 * 864e5;
const BERJALAN = ["FUNDED", "PLANTING", "GROWING", "HARVESTED"];

type Arus = { tahun: number; nilai: number };

export interface Kelayakan {
  modal: number;
  hasilRendah: number;
  hasilTinggi: number;
  irr: number | null;
  /** Tahun sampai modal kembali; null bila proyeksi tidak menutup modal. */
  balikModal: number | null;
  npv: number;
  npvRendah: number;
  npvTinggi: number;
  indeks: number;
  ebitda: number;
  margin: number;
}

export function investasiBerjalan(semua: Investment[]): Investment[] {
  return semua.filter((i) => BERJALAN.includes(i.status));
}

const nilaiKini = (arus: Arus[], r: number) => arus.reduce((s, a) => s + a.nilai / (1 + r) ** a.tahun, 0);

/** Bagi dua sampai NPV nol. Arusnya satu kali keluar lalu masuk, jadi akarnya tunggal. */
function hitungIrr(modal: number, arus: Arus[]): number | null {
  let a = -0.99;
  let b = 10;
  if (modal <= 0 || nilaiKini(arus, a) < modal || nilaiKini(arus, b) > modal) return null;
  for (let n = 0; n < 100; n++) {
    const t = (a + b) / 2;
    if (nilaiKini(arus, t) > modal) a = t;
    else b = t;
  }
  return (a + b) / 2;
}

export function hitungKelayakan(semua: Investment[]): Kelayakan | null {
  const aktif = investasiBerjalan(semua);
  const modal = aktif.reduce((s, i) => s + i.total, 0);
  if (modal <= 0) return null;
  const arus = (perPohon: (i: Investment) => number): Arus[] =>
    aktif.map((i) => ({ tahun: i.package.durationMonths / 12, nilai: i.treeCount * perPohon(i) })).sort((x, y) => x.tahun - y.tahun);
  const jumlah = (a: Arus[]) => a.reduce((s, x) => s + x.nilai, 0);
  const rendah = arus((i) => i.package.projectionLowPerTree);
  const tinggi = arus((i) => i.package.projectionHighPerTree);
  const tengah = arus((i) => (i.package.projectionLowPerTree + i.package.projectionHighPerTree) / 2);

  let terkumpul = 0;
  const balik = tengah.find((x) => (terkumpul += x.nilai) >= modal);
  const hasil = jumlah(tengah);
  const kini = nilaiKini(tengah, DISKONTO);
  return {
    modal,
    hasilRendah: jumlah(rendah),
    hasilTinggi: jumlah(tinggi),
    irr: hitungIrr(modal, tengah),
    balikModal: balik ? balik.tahun : null,
    npv: kini - modal,
    npvRendah: nilaiKini(rendah, DISKONTO) - modal,
    npvTinggi: nilaiKini(tinggi, DISKONTO) - modal,
    indeks: kini / modal,
    ebitda: hasil - modal,
    margin: hasil > 0 ? (hasil - modal) / hasil : 0,
  };
}

/** Persen masa tanam yang sudah lewat, dirata-rata menurut besar dana. Belum ditanam dihitung 0. */
export function waktuBerjalan(semua: Investment[], kini = Date.now()): number | null {
  const aktif = investasiBerjalan(semua);
  const modal = aktif.reduce((s, i) => s + i.total, 0);
  if (modal <= 0) return null;
  const lewat = aktif.reduce((s, i) => {
    if (!i.plantedAt || i.package.durationMonths <= 0) return s;
    const f = (kini - new Date(i.plantedAt).getTime()) / (i.package.durationMonths * BULAN_MS);
    return s + i.total * Math.min(1, Math.max(0, f));
  }, 0);
  return (lewat / modal) * 100;
}

/** Kegiatan yang sedang berjalan dan jadwal berikutnya untuk satu investasi. Null bila dibatalkan. */
export function kegiatan(i: Investment, tugas: Task[] | null, kini = Date.now()): { berjalan: string; berikutnya: string; tenggat: string | null; tertunda: boolean } | null {
  if (i.status === "CANCELLED") return null;
  const berjalan: Record<string, string> = {
    PENDING_PAYMENT: "Belum dimulai",
    FUNDED: "Persiapan tanam",
    PLANTING: "Penanaman",
    GROWING: "Perawatan pohon",
    HARVESTED: "Penjualan hasil panen",
    COMPLETED: "Selesai",
  };
  const tetap: Record<string, string> = {
    PENDING_PAYMENT: "Penanaman, dijadwalkan setelah pembayaran",
    HARVESTED: "Bagi hasil setelah panen terjual",
    COMPLETED: "Tidak ada, semua kegiatan selesai",
  };
  const hasil = { berjalan: berjalan[i.status] ?? "–", tenggat: null, tertunda: false };
  if (tetap[i.status]) return { ...hasil, berikutnya: tetap[i.status] };
  if (!tugas) return { ...hasil, berikutnya: "Jadwal belum bisa dimuat" };
  const t = tugas.filter((x) => x.investmentId === i.id && x.status === "TODO" && !(i.status === "PLANTING" && x.activity === "PENANAMAN")).sort((a, b) => a.dueDate.localeCompare(b.dueDate))[0];
  if (!t) return { ...hasil, berikutnya: i.status === "PLANTING" ? "Perawatan, setelah penanaman disetujui" : "Belum dijadwalkan" };
  return { ...hasil, berikutnya: label("activity", t.activity), tenggat: t.dueDate, tertunda: new Date(t.dueDate).getTime() < kini };
}
