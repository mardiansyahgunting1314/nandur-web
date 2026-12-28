import { describe, expect, it } from "vitest";
import { angka, hektare, jarakTanam, lamaBulan, rentang, rentangRupiah, rupiah, tanggal, tanggalJam } from "@/lib/format";
import { label, nada, pilihan } from "@/lib/labels";
import { kalimatKemajuan, keadaanTahap, kemajuanDariStatus } from "@/lib/tahap";

describe("rupiah", () => {
  it("memakai bentuk Rp1.250.000", () => {
    expect(rupiah(1250000)).toBe("Rp1.250.000");
    expect(rupiah(0)).toBe("Rp0");
    expect(rupiah(999)).toBe("Rp999");
    expect(rupiah(48300)).toBe("Rp48.300");
  });
  it("menangani nilai negatif dan bukan angka", () => {
    expect(rupiah(-5000)).toBe("−Rp5.000");
    expect(rupiah(null)).toBe("–");
    expect(rupiah(Number.NaN)).toBe("–");
  });
  it("proyeksi selalu rentang dua angka", () => {
    expect(rentangRupiah(100000, 250000)).toBe("Rp100.000 – Rp250.000");
  });
});

describe("angka dan satuan", () => {
  it("memakai titik ribuan dan koma desimal", () => {
    expect(angka(12345)).toBe("12.345");
    expect(angka(2.5, 1)).toBe("2,5");
    expect(angka(1234.56, 1)).toBe("1.234,6");
    expect(hektare(1.25)).toBe("1,25 ha");
  });
  it("lama, jarak tanam, rentang", () => {
    expect(lamaBulan(18)).toBe("1 tahun 6 bulan");
    expect(lamaBulan(60)).toBe("5 tahun");
    expect(lamaBulan(7)).toBe("7 bulan");
    expect(jarakTanam("3x3")).toBe("3 × 3 m");
    expect(jarakTanam("2.5x3")).toBe("2.5 × 3 m");
    expect(jarakTanam("rapat")).toBe("rapat");
    expect(rentang(5, 7, "tahun")).toBe("5–7 tahun");
    expect(rentang(5, 5, "tahun")).toBe("5 tahun");
  });
});

describe("tanggal", () => {
  it("memakai nama bulan Indonesia dan WIB", () => {
    expect(tanggal("2026-03-05T03:00:00Z")).toBe("5 Maret 2026");
    expect(tanggalJam("2026-03-05T07:30:00Z")).toBe("5 Maret 2026, 14.30 WIB");
    // 23.30 UTC sudah berganti hari di WIB
    expect(tanggal("2026-12-31T23:30:00Z")).toBe("1 Januari 2027");
    expect(tanggal(null)).toBe("–");
    expect(tanggal("bukan tanggal")).toBe("–");
  });
});

describe("label enum", () => {
  it("tidak pernah menampilkan kode mentah", () => {
    expect(label("investmentStatus", "PENDING_PAYMENT")).toBe("Menunggu pembayaran");
    expect(label("ledger", "RELEASE_TO_FARMER")).toBe("Pencairan ke Cultivator Online");
    expect(label("orderStatus", "KODE_BARU_DARI_SERVER")).toBe("Lainnya");
    expect(label("role", null)).toBe("Belum ada");
    for (const p of pilihan("investmentStatus")) expect(p.label).not.toMatch(/[A-Z]{3,}_/);
  });
  it("memberi nada status", () => {
    expect(nada("reportStatus", "NEEDS_REVISION")).toBe("bahaya");
    expect(nada("reportStatus", "APPROVED")).toBe("baik");
    expect(nada("role", "ADMIN")).toBe("netral");
  });
});

describe("tahap Lingkar Tahun", () => {
  it("memetakan status ke cincin", () => {
    expect(kemajuanDariStatus("PENDING_PAYMENT")).toMatchObject({ selesai: 0, berjalan: 0 });
    expect(kemajuanDariStatus("FUNDED")).toMatchObject({ selesai: 1, berjalan: 1 });
    expect(kemajuanDariStatus("GROWING", 50)).toMatchObject({ selesai: 2, berjalan: 2, porsi: 0.5 });
    expect(kemajuanDariStatus("HARVESTED")).toMatchObject({ selesai: 4, berjalan: 4 });
    expect(kemajuanDariStatus("COMPLETED")).toMatchObject({ selesai: 5, berjalan: null });
    expect(kemajuanDariStatus("CANCELLED").dibatalkan).toBe(true);
  });
  it("menjepit porsi agar cincin berjalan selalu terlihat sebagian", () => {
    expect(kemajuanDariStatus("GROWING", 0).porsi).toBeGreaterThan(0);
    expect(kemajuanDariStatus("GROWING", 400).porsi).toBeLessThan(1);
    expect(kemajuanDariStatus("GROWING", Number.NaN).porsi).toBeGreaterThan(0);
  });
  it("menyusun keadaan dan kalimat pembaca layar", () => {
    const k = kemajuanDariStatus("GROWING", 40);
    expect([0, 1, 2, 3, 4].map((i) => keadaanTahap(k, i))).toEqual(["selesai", "selesai", "berjalan", "belum", "belum"]);
    expect(kalimatKemajuan(k)).toBe("Tahap 3 dari 5: Dana, Tanam selesai; tahap Tumbuh sedang berjalan; Panen, Hasil belum dimulai.");
    expect(kalimatKemajuan(kemajuanDariStatus("COMPLETED"))).toContain("Semua tahap selesai");
    expect(kalimatKemajuan(kemajuanDariStatus("CANCELLED"))).toContain("dibatalkan");
  });
});
