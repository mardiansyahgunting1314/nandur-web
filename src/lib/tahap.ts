import type { InvestmentStatus } from "./types";

/** Lima cincin Lingkar Tahun, dari dalam ke luar. */
export const TAHAP = ["Dana", "Tanam", "Tumbuh", "Panen", "Hasil"] as const;
export type KeadaanTahap = "selesai" | "berjalan" | "belum";

export interface KemajuanTahap {
  /** Jumlah tahap yang sudah dilalui penuh. */
  selesai: number;
  /** Indeks tahap yang sedang berjalan, atau null. */
  berjalan: number | null;
  /** Seberapa jauh tahap berjalan terisi, 0..1. */
  porsi: number;
  dibatalkan: boolean;
}

const jepit = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));

export function kemajuanDariStatus(status: InvestmentStatus, progressPct = 0): KemajuanTahap {
  switch (status) {
    case "PENDING_PAYMENT":
      return { selesai: 0, berjalan: 0, porsi: 0.2, dibatalkan: false };
    case "FUNDED":
      return { selesai: 1, berjalan: 1, porsi: 0.12, dibatalkan: false };
    case "PLANTING":
      return { selesai: 1, berjalan: 1, porsi: 0.6, dibatalkan: false };
    case "GROWING":
      return {
        selesai: 2,
        berjalan: 2,
        porsi: jepit((Number.isFinite(progressPct) ? progressPct : 0) / 100, 0.08, 0.95),
        dibatalkan: false,
      };
    case "HARVESTED":
      return { selesai: 4, berjalan: 4, porsi: 0.5, dibatalkan: false };
    case "COMPLETED":
      return { selesai: 5, berjalan: null, porsi: 0, dibatalkan: false };
    default:
      return { selesai: 0, berjalan: null, porsi: 0, dibatalkan: status === "CANCELLED" };
  }
}

export function keadaanTahap(k: KemajuanTahap, indeks: number): KeadaanTahap {
  if (indeks < k.selesai) return "selesai";
  if (k.berjalan === indeks) return "berjalan";
  return "belum";
}

/** Kalimat untuk pembaca layar. */
export function kalimatKemajuan(k: KemajuanTahap): string {
  if (k.dibatalkan) return "Investasi dibatalkan. Tidak ada tahap yang berjalan.";
  if (k.selesai >= TAHAP.length) return "Semua tahap selesai: Dana, Tanam, Tumbuh, Panen, Hasil.";
  const bagian: string[] = [];
  if (k.selesai > 0) bagian.push(`${TAHAP.slice(0, k.selesai).join(", ")} selesai`);
  if (k.berjalan !== null) bagian.push(`tahap ${TAHAP[k.berjalan]} sedang berjalan`);
  const sisa = TAHAP.slice(Math.max(k.selesai, (k.berjalan ?? -1) + 1));
  if (sisa.length) bagian.push(`${sisa.join(", ")} belum dimulai`);
  const urutan = (k.berjalan ?? k.selesai) + 1;
  return `Tahap ${Math.min(urutan, TAHAP.length)} dari ${TAHAP.length}: ${bagian.join("; ")}.`;
}
