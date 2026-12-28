import { describe, expect, it } from "vitest";
import { hitungKelayakan, kegiatan, waktuBerjalan } from "@/lib/kelayakan";
import type { Investment, Task } from "@/lib/types";
import { buatBackend } from "@/tiruan/inti.mjs";

const inv = (ubah: object = {}, paket: object = {}) =>
  ({ id: "a", status: "GROWING", total: 1000, treeCount: 10, plantedAt: null, package: { durationMonths: 24, projectionLowPerTree: 100, projectionHighPerTree: 188, ...paket }, ...ubah }) as unknown as Investment;

describe("indikator kelayakan", () => {
  it("cocok dengan hitungan tangan: 1.000 menjadi 1.440 dalam 2 tahun", () => {
    const k = hitungKelayakan([inv(), inv({ status: "CANCELLED" }), inv({ status: "PENDING_PAYMENT" })])!;
    expect(k.irr).toBeCloseTo(0.2, 6);
    expect(k.balikModal).toBe(2);
    expect(k.npv).toBeCloseTo(1440 / 1.21 - 1000, 6);
    expect(k.indeks).toBeCloseTo(1440 / 1.21 / 1000, 6);
    expect(k.ebitda).toBe(440);
    expect(k.margin).toBeCloseTo(440 / 1440, 6);
    expect(k.npvRendah).toBeCloseTo(1000 / 1.21 - 1000, 6);
    expect([k.hasilRendah, k.hasilTinggi]).toEqual([1000, 1880]);
  });
  it("proyeksi di bawah modal: IRR negatif dan modal tidak kembali", () => {
    const k = hitungKelayakan([inv({}, { projectionLowPerTree: 40, projectionHighPerTree: 60 })])!;
    expect(k.irr).toBeLessThan(0);
    expect(k.balikModal).toBeNull();
  });
  it("dua masa tanam: modal kembali saat panen kedua", () => {
    expect(hitungKelayakan([inv({}, { projectionLowPerTree: 150, projectionHighPerTree: 150 }), inv({}, { durationMonths: 60 })])!.balikModal).toBe(5);
  });
  it("tanpa investasi berjalan tidak ada angka", () => {
    expect(hitungKelayakan([inv({ status: "COMPLETED" })])).toBeNull();
    expect(waktuBerjalan([])).toBeNull();
  });
  it("waktu berjalan ditimbang menurut dana dan tidak melewati 100%", () => {
    const kini = Date.parse("2026-12-01");
    const setengah = new Date(kini - 12 * 30.44 * 864e5).toISOString();
    expect(waktuBerjalan([inv({ plantedAt: setengah })], kini)).toBeCloseTo(50, 6);
    expect(waktuBerjalan([inv({ plantedAt: setengah }), inv({ total: 3000 })], kini)).toBeCloseTo(12.5, 6);
    expect(waktuBerjalan([inv({ plantedAt: "2000-01-01" })], kini)).toBe(100);
  });
});

describe("kegiatan", () => {
  const t = (dueDate: string, investmentId = "a", activity = "PEMUPUKAN") => ({ investmentId, dueDate, activity, status: "TODO" }) as unknown as Task;
  it("memilih tugas terdekat milik investasi itu", () => {
    const kini = Date.parse("2026-12-01");
    expect(kegiatan(inv(), [t("2027-03-01"), t("2027-01-01", "lain"), t("2027-02-01", "a", "PENGUKURAN")], kini)).toMatchObject({ berjalan: "Perawatan pohon", berikutnya: "Pengukuran", tenggat: "2027-02-01", tertunda: false });
    expect(kegiatan(inv(), [t("2026-11-01")], kini)!.tertunda).toBe(true);
    expect(kegiatan(inv(), [])!.berikutnya).toBe("Belum dijadwalkan");
    expect(kegiatan(inv({ status: "PLANTING" }), [t("2027-01-01", "a", "PENANAMAN")])!.berikutnya).toBe("Perawatan, setelah penanaman disetujui");
    expect(kegiatan(inv(), null)!.berikutnya).toBe("Jadwal belum bisa dimuat");
    expect(kegiatan(inv({ status: "CANCELLED" }), [])).toBeNull();
  });
  it("penanam hanya menerima tugas dari investasinya sendiri", () => {
    const b = buatBackend();
    const token = (b.tangani({ method: "POST", jalur: "/auth/login", body: { email: "demo@nandur.com", password: "user123" } }).body as { data: { accessToken: string } }).data.accessToken;
    const ambil = <T,>(jalur: string) => (b.tangani({ method: "GET", jalur, token, query: { pageSize: "100" } }).body as { data: T }).data;
    const milik = new Set(ambil<Investment[]>("/investments").map((i) => i.id));
    const tugas = ambil<Task[]>("/tasks");
    expect(tugas.length).toBeGreaterThan(0);
    expect(tugas.every((x) => milik.has(x.investmentId))).toBe(true);
  });
});
