import { beforeEach, describe, expect, it } from "vitest";
import { bacaCatatan, catat, hapusCatatan, samarkan } from "@/lib/catatan";

describe("catatan kejadian untuk halaman Debug", () => {
  beforeEach(() => hapusCatatan());

  it("menyamarkan id, email, token, angka panjang, dan query string", () => {
    expect(samarkan("POST /lands/00000000-0000-4000-8004-000000000005/submit")).toBe("POST /lands/:id/submit");
    expect(samarkan("GET /admin/users/3f2a9c1e77aa4b1d8c0e5566778899aa")).toBe("GET /admin/users/:id");
    expect(samarkan("POST /api/sesi/lupa-sandi?email=orang@contoh.test&code=123456")).toBe("POST /api/sesi/lupa-sandi");
    expect(samarkan("masuk orang@contoh.test")).toBe("masuk :email");
    expect(samarkan("token at_0123456789abcdef0123456789abcdef0123456789abcdef")).toBe("token :token");
    expect(samarkan("kode 123456 nik 3507010101900002")).toBe("kode :angka nik :angka");
  });

  it("hanya menyimpan waktu, jenis, teks tersamar, status, dan lama", () => {
    catat({ jenis: "kirim", teks: "POST /orders/00000000-0000-4000-8013-000000000001/confirm", status: 200, ms: 12.6, ...({ body: { password: "rahasia" } } as object) });
    const [c] = bacaCatatan();
    expect(Object.keys(c).sort()).toEqual(["jenis", "ms", "status", "teks", "waktu"]);
    expect(c).toMatchObject({ jenis: "kirim", teks: "POST /orders/:id/confirm", status: 200, ms: 13 });
    expect(JSON.stringify(bacaCatatan())).not.toContain("rahasia");
  });

  it("paling banyak 50, yang terbaru lebih dulu", () => {
    for (let i = 0; i < 60; i++) catat({ jenis: "muat", teks: `langkah ${i % 10}` });
    catat({ jenis: "galat", teks: "terakhir" });
    const d = bacaCatatan();
    expect(d).toHaveLength(50);
    expect(d[0].teks).toBe("terakhir");
  });

  it("hapusCatatan mengosongkan daftar", () => {
    catat({ jenis: "sesi", teks: "POST /api/sesi/masuk" });
    hapusCatatan();
    expect(bacaCatatan()).toEqual([]);
  });
});
