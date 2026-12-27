import { describe, expect, it } from "vitest";
import { buatBackend, VERSI_KEADAAN } from "@/tiruan/inti.mjs";

type B = ReturnType<typeof buatBackend>;
type Galat = { error: { code: string; message: string } };
type Auth = { data: { accessToken: string; refreshToken: string; user: { id: string } } };

const EMAIL = "uji@contoh.test";
const post = (b: B, jalur: string, body: unknown, token?: string) => b.tangani({ method: "POST", jalur, body, token });
const kode = (r: ReturnType<B["tangani"]>) => (r.body as Galat).error.code;

function daftar(b: B, email = EMAIL, password = "sandi-lama-1") {
  const r = post(b, "/auth/register", { name: "Pengguna Uji", email, phone: "081200000099", password, role: "INVESTOR" });
  expect(r.status).toBe(201);
  return (r.body as Auth).data;
}
const masuk = (b: B, password: string, email = EMAIL) => post(b, "/auth/login", { email, password });
function mintaKode(b: B, email = EMAIL): string {
  const r = post(b, "/auth/forgot-password", { email });
  expect(r.status).toBe(202);
  const d = (r.body as { data: { sent: boolean; demoCode?: string } }).data;
  expect(d.demoCode).toMatch(/^\d{6}$/);
  return d.demoCode as string;
}
const salahDari = (benar: string) => (benar === "000000" ? "111111" : "000000");

describe("lupa kata sandi", () => {
  it("jawaban sama untuk email terdaftar maupun tidak, kecuali demoCode", () => {
    const b = buatBackend();
    daftar(b);
    const ada = post(b, "/auth/forgot-password", { email: EMAIL });
    const tiada = post(b, "/auth/forgot-password", { email: "tidak-ada@contoh.test" });
    expect(ada.status).toBe(202);
    expect(tiada.status).toBe(202);
    expect(tiada.body).toEqual({ data: { sent: true } });
    expect((ada.body as { data: { sent: boolean } }).data.sent).toBe(true);
  });

  it("email tidak sah ditolak sebagai VALIDATION_ERROR", () => {
    const r = post(buatBackend(), "/auth/forgot-password", { email: "bukan-email" });
    expect(r.status).toBe(400);
    expect(kode(r)).toBe("VALIDATION_ERROR");
  });

  it("tanpa mode demo: 503 EMAIL_NOT_CONFIGURED untuk semua email", () => {
    const b = buatBackend({ modeDemo: false });
    daftar(b);
    for (const email of [EMAIL, "tidak-ada@contoh.test", "demo@nandor.com"]) {
      const r = post(b, "/auth/forgot-password", { email });
      expect(r.status).toBe(503);
      expect(kode(r)).toBe("EMAIL_NOT_CONFIGURED");
    }
  });

  it.each(["demo@nandor.com", "admin@nandur.test", "petani@nandur.test", "pembeli@nandur.test"])("akun demo bersama %s: 409 DEMO_ACCOUNT di lupa, atur ulang, dan ganti", (email) => {
    const b = buatBackend();
    const lupa = post(b, "/auth/forgot-password", { email });
    expect([lupa.status, kode(lupa)]).toEqual([409, "DEMO_ACCOUNT"]);
    const atur = post(b, "/auth/reset-password", { email, code: "123456", password: "sandi-baru-1" });
    expect([atur.status, kode(atur)]).toEqual([409, "DEMO_ACCOUNT"]);
    const a = (masuk(b, "password123", email).body as Auth).data;
    const ganti = post(b, "/auth/change-password", { currentPassword: "password123", newPassword: "sandi-baru-1" }, a.accessToken);
    expect([ganti.status, kode(ganti)]).toEqual([409, "DEMO_ACCOUNT"]);
    expect(masuk(b, "password123", email).status).toBe(200);
  });

  it("kode benar mengganti kata sandi, sekali pakai, dan mencabut semua sesi", () => {
    const b = buatBackend();
    const sesi = daftar(b);
    const k = mintaKode(b);
    expect(post(b, "/auth/reset-password", { email: EMAIL, code: k, password: "pendek" }).status).toBe(400);
    const r = post(b, "/auth/reset-password", { email: EMAIL, code: k, password: "sandi-baru-1" });
    expect(r.status).toBe(204);
    expect(masuk(b, "sandi-lama-1").status).toBe(401);
    expect(masuk(b, "sandi-baru-1").status).toBe(200);
    // sesi lama mati: token akses dan refresh
    expect(b.tangani({ method: "GET", jalur: "/me", token: sesi.accessToken }).status).toBe(401);
    expect(post(b, "/auth/refresh", { refreshToken: sesi.refreshToken }).status).toBe(401);
    // kode tidak bisa dipakai lagi
    const lagi = post(b, "/auth/reset-password", { email: EMAIL, code: k, password: "sandi-lain-22" });
    expect([lagi.status, kode(lagi)]).toEqual([400, "INVALID_CODE"]);
  });

  it("lima kali salah mematikan kode, walau kemudian kodenya benar", () => {
    const b = buatBackend();
    daftar(b);
    const k = mintaKode(b);
    for (let i = 0; i < 5; i++) {
      const r = post(b, "/auth/reset-password", { email: EMAIL, code: salahDari(k), password: "sandi-baru-1" });
      expect([r.status, kode(r)]).toEqual([400, "INVALID_CODE"]);
    }
    const r = post(b, "/auth/reset-password", { email: EMAIL, code: k, password: "sandi-baru-1" });
    expect([r.status, kode(r)]).toEqual([400, "INVALID_CODE"]);
    expect(masuk(b, "sandi-lama-1").status).toBe(200);
  });

  it("kode kedaluwarsa setelah 15 menit", () => {
    let jam = 1_000_000;
    const b = buatBackend({ sekarang: () => jam });
    daftar(b);
    const k = mintaKode(b);
    jam += 15 * 60 * 1000 + 1;
    const r = post(b, "/auth/reset-password", { email: EMAIL, code: k, password: "sandi-baru-1" });
    expect([r.status, kode(r)]).toEqual([400, "INVALID_CODE"]);
    const k2 = mintaKode(b);
    jam += 14 * 60 * 1000;
    expect(post(b, "/auth/reset-password", { email: EMAIL, code: k2, password: "sandi-baru-1" }).status).toBe(204);
  });

  it("kode baru membatalkan kode lama", () => {
    const b = buatBackend();
    daftar(b);
    const lama = mintaKode(b);
    let baru = mintaKode(b);
    while (baru === lama) baru = mintaKode(b);
    expect(kode(post(b, "/auth/reset-password", { email: EMAIL, code: lama, password: "sandi-baru-1" }))).toBe("INVALID_CODE");
    expect(post(b, "/auth/reset-password", { email: EMAIL, code: baru, password: "sandi-baru-1" }).status).toBe(204);
  });

  it("email tak dikenal atau tanpa kode: INVALID_CODE", () => {
    const b = buatBackend();
    daftar(b);
    expect(kode(post(b, "/auth/reset-password", { email: "tidak-ada@contoh.test", code: "123456", password: "sandi-baru-1" }))).toBe("INVALID_CODE");
    expect(kode(post(b, "/auth/reset-password", { email: EMAIL, code: "123456", password: "sandi-baru-1" }))).toBe("INVALID_CODE");
  });

  it("kode tidak tersimpan sebagai teks dan bertahan lewat ekspor", () => {
    const b = buatBackend();
    daftar(b);
    const k = mintaKode(b);
    const salinan = JSON.stringify(b.ekspor());
    expect(salinan).not.toContain(`"${k}"`);
    const b2 = buatBackend({ keadaan: JSON.parse(salinan) });
    expect(post(b2, "/auth/reset-password", { email: EMAIL, code: k, password: "sandi-baru-1" }).status).toBe(204);
  });
});

describe("ganti kata sandi", () => {
  it("perlu masuk, kata sandi lama yang benar, dan minimal 8 huruf", () => {
    const b = buatBackend();
    const a = daftar(b);
    expect(post(b, "/auth/change-password", { currentPassword: "sandi-lama-1", newPassword: "sandi-baru-1" }).status).toBe(401);
    const salah = post(b, "/auth/change-password", { currentPassword: "keliru-123", newPassword: "sandi-baru-1" }, a.accessToken);
    expect([salah.status, kode(salah)]).toEqual([400, "WRONG_PASSWORD"]);
    expect(kode(post(b, "/auth/change-password", { currentPassword: "sandi-lama-1", newPassword: "pendek" }, a.accessToken))).toBe("VALIDATION_ERROR");
  });

  it("berhasil: sesi ini tetap hidup, sesi lain dicabut, kata sandi lama tidak berlaku", () => {
    const b = buatBackend();
    const ini = daftar(b);
    const lain = (masuk(b, "sandi-lama-1").body as Auth).data;
    expect(post(b, "/auth/change-password", { currentPassword: "sandi-lama-1", newPassword: "sandi-baru-1", refreshToken: ini.refreshToken }, ini.accessToken).status).toBe(204);
    expect(b.tangani({ method: "GET", jalur: "/me", token: ini.accessToken }).status).toBe(200);
    expect(post(b, "/auth/refresh", { refreshToken: ini.refreshToken }).status).toBe(200);
    expect(post(b, "/auth/refresh", { refreshToken: lain.refreshToken }).status).toBe(401);
    expect(masuk(b, "sandi-lama-1").status).toBe(401);
    expect(masuk(b, "sandi-baru-1").status).toBe(200);
  });
});

describe("tambahan kontrak", () => {
  it("ganti kata sandi tanpa refreshToken mencabut semua sesi; refreshToken milik orang lain diabaikan", () => {
    const b = buatBackend();
    const ini = daftar(b);
    const orang = daftar(b, "lain@contoh.test");
    expect(post(b, "/auth/change-password", { currentPassword: "sandi-lama-1", newPassword: "sandi-baru-1", refreshToken: orang.refreshToken }, ini.accessToken).status).toBe(204);
    expect(post(b, "/auth/refresh", { refreshToken: ini.refreshToken }).status).toBe(401);
    expect(post(b, "/auth/refresh", { refreshToken: orang.refreshToken }).status).toBe(200);
  });

  it("code harus teks", () => {
    const b = buatBackend();
    daftar(b);
    const k = mintaKode(b);
    const r = post(b, "/auth/reset-password", { email: EMAIL, code: Number(k), password: "sandi-baru-1" });
    expect([r.status, kode(r)]).toEqual([400, "VALIDATION_ERROR"]);
  });

  it("paling banyak 5 permintaan kode per email per 15 menit, juga untuk email tak dikenal", () => {
    let jam = 5_000_000;
    const b = buatBackend({ sekarang: () => jam });
    daftar(b);
    for (const email of [EMAIL, "tidak-ada@contoh.test"]) {
      for (let i = 0; i < 5; i++) expect(post(b, "/auth/forgot-password", { email }).status).toBe(202);
      const r = post(b, "/auth/forgot-password", { email });
      expect([r.status, kode(r)]).toEqual([429, "RATE_LIMITED"]);
    }
    jam += 15 * 60 * 1000;
    expect(post(b, "/auth/forgot-password", { email: EMAIL }).status).toBe(202);
  });

  it("paling banyak 15 percobaan atur ulang per email per 15 menit", () => {
    let jam = 5_000_000;
    const b = buatBackend({ sekarang: () => jam });
    daftar(b);
    for (let i = 0; i < 15; i++) expect(kode(post(b, "/auth/reset-password", { email: EMAIL, code: "000000", password: "sandi-baru-1" }))).toBe("INVALID_CODE");
    const r = post(b, "/auth/reset-password", { email: EMAIL, code: "000000", password: "sandi-baru-1" });
    expect([r.status, kode(r)]).toEqual([429, "RATE_LIMITED"]);
    jam += 15 * 60 * 1000;
    const k = mintaKode(b);
    expect(post(b, "/auth/reset-password", { email: EMAIL, code: k, password: "sandi-baru-1" }).status).toBe(204);
  });

  it("petani yang ditolak melihat alasannya di /me", () => {
    const b = buatBackend();
    const admin = (masuk(b, "password123", "admin@nandur.test").body as Auth).data.accessToken;
    const p2 = (masuk(b, "password123", "petani2@nandur.test").body as Auth).data;
    expect(post(b, `/admin/users/${p2.user.id}/verify`, { approve: false, reason: "Foto KTP buram." }, admin).status).toBe(200);
    const saya = b.tangani({ method: "GET", jalur: "/me", token: p2.accessToken });
    expect((saya.body as { data: { rejectionReason: string | null } }).data.rejectionReason).toBe("Foto KTP buram.");
  });
});

describe("simpanan versi lama", () => {
  // Bentuk ekspor() versi 1: tanpa penyimpanan kode dan dengan data contoh lama.
  const lama = () => {
    const s = JSON.parse(JSON.stringify(buatBackend().ekspor()));
    s.versi = 1;
    delete s.auth.kode;
    s.db.lands = s.db.lands.slice(0, 5);
    return s;
  };

  it("diganti data contoh baru tanpa galat, dan semua layar tahap 2 punya datanya", () => {
    expect(VERSI_KEADAAN).toBeGreaterThan(1);
    const b = buatBackend({ keadaan: lama() });
    const a = (masuk(b, "password123", "petani@nandur.test").body as Auth).data;
    const lahan = b.tangani({ method: "GET", jalur: "/lands", token: a.accessToken });
    expect(lahan.status).toBe(200);
    const daftarLahan = (lahan.body as { data: { status: string; rejectionReason: string | null }[] }).data;
    expect(daftarLahan.some((l) => l.status === "REJECTED" && l.rejectionReason)).toBe(true);
    expect(b.tangani({ method: "GET", jalur: "/demands", token: a.accessToken }).status).toBe(200);
    expect(post(b, "/auth/forgot-password", { email: "tidak-ada@contoh.test" }).status).toBe(202);
  });

  it("simpanan versi sekarang tanpa penyimpanan kode tetap bisa dipakai", () => {
    const s = JSON.parse(JSON.stringify(buatBackend().ekspor()));
    delete s.auth.kode;
    const b = buatBackend({ keadaan: s });
    daftar(b);
    expect(mintaKode(b)).toMatch(/^\d{6}$/);
  });
});

describe("lahan, verifikasi, permintaan, panduan", () => {
  const sesi = (b: B, email: string) => (masuk(b, "password123", email).body as Auth).data.accessToken;
  const isiLahan = { name: "Kebun Uji", province: "Jawa Barat", regency: "Kabupaten Contoh", district: "Kecamatan Contoh", address: "Blok Uji", areaHa: 1, elevationM: 500, soilType: "Lempung", lat: -6.9, lng: 107.1 };

  it("lahan: peran menentukan tujuan, ditolak lalu diperbaiki dan diajukan lagi", () => {
    const b = buatBackend();
    const penanam = sesi(b, "demo@nandor.com");
    const admin = sesi(b, "admin@nandur.test");
    const buat = post(b, "/lands", isiLahan, penanam);
    expect(buat.status).toBe(201);
    const l = (buat.body as { data: { id: string; purpose: string; status: string } }).data;
    expect([l.purpose, l.status]).toEqual(["OWN_SERVICE", "DRAFT"]);
    expect(post(b, `/lands/${l.id}/submit`, {}, penanam).status).toBe(200);
    expect(b.tangani({ method: "PATCH", jalur: `/lands/${l.id}`, body: { name: "Ubah" }, token: penanam }).status).toBe(409);
    expect(post(b, `/admin/lands/${l.id}/review`, { approve: false }, admin).status).toBe(400);
    expect(post(b, `/admin/lands/${l.id}/review`, { approve: false, reason: "Titik lokasi keliru." }, admin).status).toBe(200);
    const kabar = b.tangani({ method: "GET", jalur: "/notifications", token: penanam });
    expect(JSON.stringify(kabar.body)).toContain("Titik lokasi keliru.");
    expect(b.tangani({ method: "PATCH", jalur: `/lands/${l.id}`, body: { lat: -6.91 }, token: penanam }).status).toBe(200);
    const ajukan = post(b, `/lands/${l.id}/submit`, {}, penanam);
    expect((ajukan.body as { data: { status: string; rejectionReason: string | null } }).data).toMatchObject({ status: "SUBMITTED", rejectionReason: null });
    expect(b.tangani({ method: "GET", jalur: `/lands/${l.id}`, token: sesi(b, "petani@nandur.test") }).status).toBe(403);
  });

  it("verifikasi petani: kirim, ditolak dengan alasan, kirim ulang", () => {
    const b = buatBackend();
    const baru = post(b, "/auth/register", { name: "Petani Uji", email: "petani-uji@contoh.test", phone: "081200000098", password: "sandi-uji-1", role: "FARMER" });
    const t = (baru.body as Auth).data;
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    const up = b.tangani({ method: "POST", jalur: "/uploads", token: t.accessToken, berkas: { bytes: png, nama: "ktp.png", visibility: "PRIVATE" } });
    expect(up.status).toBe(201);
    const ktpUploadId = (up.body as { data: { id: string } }).data.id;
    const isi = { idNumber: "0000000000000000", bankName: "Bank Contoh", bankAccount: "0000000000", bankHolder: "Petani Uji", ktpUploadId };
    expect((post(b, "/me/verification", isi, t.accessToken).body as { data: { verificationStatus: string } }).data.verificationStatus).toBe("PENDING");
    const admin = sesi(b, "admin@nandur.test");
    expect(post(b, `/admin/users/${t.user.id}/verify`, { approve: false, reason: "Foto KTP buram." }, admin).status).toBe(200);
    expect(JSON.stringify(b.tangani({ method: "GET", jalur: "/notifications", token: t.accessToken }).body)).toContain("Foto KTP buram.");
    expect(post(b, "/me/verification", isi, t.accessToken).status).toBe(200);
    expect(post(b, "/me/verification", isi, sesi(b, "demo@nandor.com")).status).toBe(403);
  });

  it("permintaan pembeli: buat, terlihat petani, tutup", () => {
    const b = buatBackend();
    const pembeli = sesi(b, "pembeli@nandur.test");
    const petani = sesi(b, "petani@nandur.test");
    const awal = (b.tangani({ method: "GET", jalur: "/demands", token: petani }).body as { data: unknown[] }).data.length;
    expect(awal).toBeGreaterThanOrEqual(2);
    expect(post(b, "/demands", { type: "REGULAR", commodity: "Durian", productType: "BUAH", volume: 100, unit: "kg", targetPrice: 40000 }, pembeli).status).toBe(400);
    const buat = post(b, "/demands", { type: "ONE_TIME", commodity: "Durian", productType: "BUAH", volume: 100, unit: "kg", targetPrice: 40000, specification: "Matang pohon." }, pembeli);
    expect(buat.status).toBe(201);
    const id = (buat.body as { data: { id: string } }).data.id;
    expect((b.tangani({ method: "GET", jalur: "/demands", token: petani }).body as { data: unknown[] }).data.length).toBe(awal + 1);
    expect(post(b, `/demands/${id}/close`, {}, petani).status).toBe(403);
    expect(post(b, `/demands/${id}/close`, {}, pembeli).status).toBe(200);
    expect(post(b, `/demands/${id}/close`, {}, pembeli).status).toBe(409);
    expect((b.tangani({ method: "GET", jalur: "/demands", token: petani }).body as { data: unknown[] }).data.length).toBe(awal);
  });

  it("panduan perawatan: sedikitnya 8 butir, semua kelompok, bisa disaring", () => {
    const b = buatBackend();
    const semua = (b.tangani({ method: "GET", jalur: "/care-items", query: { pageSize: "100" } }).body as { data: { category: string; speciesSlugs: string[] }[] }).data;
    expect(semua.length).toBeGreaterThanOrEqual(8);
    expect(new Set(semua.map((c) => c.category)).size).toBe(6);
    const saring = (b.tangani({ method: "GET", jalur: "/care-items", query: { category: "PUPUK", species: "sengon" } }).body as { data: { category: string; speciesSlugs: string[] }[] }).data;
    expect(saring.length).toBeGreaterThan(0);
    expect(saring.every((c) => c.category === "PUPUK" && c.speciesSlugs.includes("sengon"))).toBe(true);
  });
});
