import { describe, expect, it } from "vitest";
import { berandaPeran, jalurAman, tujuanSetelahMasuk } from "@/lib/redirect";
import { alamatBerkas } from "@/lib/media";
import { tautanKabar } from "@/lib/kabar";

describe("jalurAman", () => {
  it("menerima jalur lokal beserta query dan hash", () => {
    expect(jalurAman("/penanam")).toBe("/penanam");
    expect(jalurAman("/paket?zone=TINGGI&page=2")).toBe("/paket?zone=TINGGI&page=2");
    expect(jalurAman("/penanam/investasi/abc#dana")).toBe("/penanam/investasi/abc#dana");
  });
  it.each([
    "https://jahat.example/",
    "//jahat.example",
    "/\\jahat.example",
    "\\\\jahat.example",
    "/%2F%2Fjahat.example",
    "/%5Cjahat.example",
    "javascript:alert(1)",
    "penanam",
    "",
    "/\tjahat",
    "/%0d%0aSet-Cookie:x=1",
    "/%E0%A4%A",
    "/api/sesi/keluar",
    "/_next/static/x.js",
    "/sesi/perbarui?next=/",
    "/" + "a".repeat(600),
  ])("menolak %j", (masukan) => {
    expect(jalurAman(masukan, "/aman")).toBe("/aman");
  });
  it("menolak yang bukan teks", () => {
    expect(jalurAman(undefined, "/x")).toBe("/x");
    expect(jalurAman(["/a"], "/x")).toBe("/x");
    expect(jalurAman(42, "/x")).toBe("/x");
  });
  it("menormalkan titik-titik tanpa keluar dari situs", () => {
    expect(jalurAman("/a/../../paket")).toBe("/paket");
  });
});

describe("tujuanSetelahMasuk", () => {
  it("memakai beranda peran bila next kosong atau tidak aman", () => {
    expect(tujuanSetelahMasuk("INVESTOR", undefined)).toBe("/penanam");
    expect(tujuanSetelahMasuk("ADMIN", "https://jahat.example")).toBe("/admin");
    expect(tujuanSetelahMasuk("BUYER", "/")).toBe(berandaPeran("BUYER"));
    expect(tujuanSetelahMasuk("FARMER", "/masuk")).toBe("/petani");
  });
  it("mengikuti next yang aman", () => {
    expect(tujuanSetelahMasuk("INVESTOR", "/penanam/tanam/123")).toBe("/penanam/tanam/123");
    expect(tujuanSetelahMasuk("BUYER", "/pasar/abc")).toBe("/pasar/abc");
  });
  it("tidak mengirim pengguna ke area peran lain", () => {
    expect(tujuanSetelahMasuk("BUYER", "/admin/laporan")).toBe("/pembeli/pesanan");
    expect(tujuanSetelahMasuk("INVESTOR", "/admin")).toBe("/penanam");
    expect(tujuanSetelahMasuk("ADMIN", "/penanam/tanam/1")).toBe("/admin");
  });
});

describe("alamatBerkas", () => {
  const id = "00000000-0000-4000-8016-000000000001";
  it("mengalihkan berkas API ke perantara bersesi", () => {
    expect(alamatBerkas(id)).toBe(`/api/berkas/${id}`);
    expect(alamatBerkas(`http://127.0.0.1:4000/v1/uploads/${id}`)).toBe(`/api/berkas/${id}`);
    expect(alamatBerkas(`/v1/uploads/${id}`)).toBe(`/api/berkas/${id}`);
  });
  it("menolak skema yang tidak dikenal", () => {
    expect(alamatBerkas("javascript:alert(1)")).toBeNull();
    expect(alamatBerkas("http://tidak-aman.example/a.png")).toBeNull();
    expect(alamatBerkas(null)).toBeNull();
    expect(alamatBerkas("https://cdn.example/a.png")).toBe("https://cdn.example/a.png");
  });
});

describe("tautanKabar", () => {
  const id = "00000000-0000-4000-8006-000000000001";
  it("memetakan jalur ringkas API ke layar web sesuai peran", () => {
    expect(tautanKabar(`/investments/${id}`, "INVESTOR")).toBe(`/penanam/investasi/${id}`);
    expect(tautanKabar(`/investments/${id}`, "ADMIN")).toBe("/admin/investasi");
    expect(tautanKabar(`/orders/${id}`, "BUYER")).toBe("/pembeli/pesanan");
    expect(tautanKabar(`/orders/${id}`, "FARMER")).toBe("/petani");
    expect(tautanKabar(`/reports/${id}`, "ADMIN")).toBe("/admin/laporan");
    expect(tautanKabar(`/packages/${id}`, "INVESTOR")).toBe(`/paket/${id}`);
  });
  it("tidak membuat tautan mati atau tautan ke luar", () => {
    expect(tautanKabar(`/tasks/${id}`, "INVESTOR")).toBe("");
    expect(tautanKabar("/me", "INVESTOR")).toBe("");
    expect(tautanKabar("https://jahat.example", "INVESTOR")).toBe("");
    expect(tautanKabar("/admin/laporan", "INVESTOR")).toBe("");
    expect(tautanKabar(`/penanam/investasi/${id}`, "INVESTOR")).toBe(`/penanam/investasi/${id}`);
    expect(tautanKabar(null, "ADMIN")).toBe("");
  });
});
