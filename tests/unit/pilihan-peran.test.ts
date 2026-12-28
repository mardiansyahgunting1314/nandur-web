import { describe, expect, it } from "vitest";
import { PILIHAN_PERAN, kodePeran } from "@/lib/pilihan-peran";
import { tujuanSetelahMasuk } from "@/lib/redirect";

describe("pilihan peran saat mendaftar", () => {
  it("empat pilihan, urut", () => {
    expect(PILIHAN_PERAN.map((p) => p.nama)).toEqual(["Penanam / Pemodal", "Pemilik Lahan", "Petani / Pekerja Pertanian", "Pembeli"]);
  });
  it("membaca kode baru, nilai lama, dan nilai tidak dikenal", () => {
    expect(kodePeran("pemilik-lahan")).toBe("pemilik-lahan");
    expect(kodePeran("FARMER")).toBe("petani");
    expect(kodePeran("BUYER")).toBe("pembeli");
    expect(kodePeran("ADMIN")).toBe("penanam");
    expect(kodePeran(undefined)).toBe("penanam");
  });
  it("pemilik lahan langsung ke halaman lahan", () => {
    expect(tujuanSetelahMasuk("FARMER", "/lahan")).toBe("/lahan");
  });
});
