import { describe, expect, it, vi } from "vitest";
import { permintaanSeasal } from "@/lib/sesi/asal";
import { cookieAman, demoAktif, opsiCookie } from "@/lib/sesi/konfig";
import { buatPembaru, pemanggilApi, type HasilPerbarui } from "@/lib/sesi/perbarui";

const tunda = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** API tiruan: refresh token berputar; memakai ulang token lama mencabut seluruh sesi. */
function apiBerputar() {
  let sah = "rt-1";
  let dicabut = false;
  let panggilan = 0;
  const panggil = async (rt: string): Promise<HasilPerbarui> => {
    panggilan++;
    await tunda(5);
    if (dicabut || rt !== sah) {
      dicabut = true;
      return { ok: false, alasan: "ditolak" };
    }
    const n = Number(sah.split("-")[1]) + 1;
    sah = `rt-${n}`;
    return { ok: true, accessToken: `at-${n}`, refreshToken: sah };
  };
  return { panggil, jumlah: () => panggilan, dicabut: () => dicabut };
}

describe("pembaruan token serentak", () => {
  it("sepuluh permintaan serentak dengan refresh token yang sama hanya memanggil API sekali", async () => {
    const api = apiBerputar();
    const perbarui = buatPembaru({ panggil: api.panggil });
    const hasil = await Promise.all(Array.from({ length: 10 }, () => perbarui("rt-1")));
    expect(api.jumlah()).toBe(1);
    expect(api.dicabut()).toBe(false);
    for (const h of hasil) expect(h).toEqual({ ok: true, accessToken: "at-2", refreshToken: "rt-2" });
  });

  it("permintaan yang terlambat membawa token lama mendapat pasangan token baru yang sama, bukan pencabutan", async () => {
    const api = apiBerputar();
    const perbarui = buatPembaru({ panggil: api.panggil });
    const pertama = await perbarui("rt-1");
    await tunda(20);
    const terlambat = await perbarui("rt-1");
    expect(terlambat).toEqual(pertama);
    expect(api.jumlah()).toBe(1);
    expect(api.dicabut()).toBe(false);
  });

  it("tanpa single-flight, API mencabut sesi (bukti bahwa uji ini bermakna)", async () => {
    const api = apiBerputar();
    const hasil = await Promise.all([api.panggil("rt-1"), api.panggil("rt-1")]);
    expect(hasil.filter((h) => !h.ok).length).toBeGreaterThan(0);
    expect(api.dicabut()).toBe(true);
  });

  it("rotasi berikutnya berjalan dengan token baru", async () => {
    const api = apiBerputar();
    const perbarui = buatPembaru({ panggil: api.panggil });
    await perbarui("rt-1");
    expect(await perbarui("rt-2")).toEqual({ ok: true, accessToken: "at-3", refreshToken: "rt-3" });
    expect(api.jumlah()).toBe(2);
  });

  it("hasil disimpan hanya selama masa tenggang", async () => {
    let kini = 1000;
    const panggil = vi.fn(async (): Promise<HasilPerbarui> => ({ ok: true, accessToken: "a", refreshToken: "b" }));
    const peta = new Map();
    const perbarui = buatPembaru({ panggil, masaTenggangMs: 60_000, sekarang: () => kini, peta });
    await perbarui("x");
    kini += 59_000;
    await perbarui("x");
    expect(panggil).toHaveBeenCalledTimes(1);
    kini += 2_000;
    await perbarui("y");
    expect(peta.has("x")).toBe(false);
  });

  it("gangguan jaringan tidak disimpan, sehingga bisa dicoba lagi", async () => {
    let gagal = true;
    const panggil = vi.fn(async (): Promise<HasilPerbarui> => {
      if (gagal) throw new Error("putus");
      return { ok: true, accessToken: "a", refreshToken: "b" };
    });
    const perbarui = buatPembaru({ panggil });
    expect(await perbarui("x")).toEqual({ ok: false, alasan: "jaringan" });
    gagal = false;
    expect(await perbarui("x")).toMatchObject({ ok: true });
    expect(panggil).toHaveBeenCalledTimes(2);
  });

  it("penolakan disimpan, sehingga token mati tidak dikirim berulang-ulang", async () => {
    const panggil = vi.fn(async (): Promise<HasilPerbarui> => ({ ok: false, alasan: "ditolak" }));
    const perbarui = buatPembaru({ panggil });
    await perbarui("x");
    await perbarui("x");
    expect(panggil).toHaveBeenCalledTimes(1);
  });
});

describe("pemanggilApi", () => {
  const jawab = (status: number, badan: unknown) =>
    vi.fn(async () => new Response(JSON.stringify(badan), { status, headers: { "content-type": "application/json" } }));

  it("mengirim refresh token dan membaca amplop data", async () => {
    const ambil = jawab(200, { data: { accessToken: "a2", refreshToken: "r2" } });
    const hasil = await pemanggilApi("http://api.test/v1", ambil as unknown as typeof fetch)("r1");
    expect(hasil).toEqual({ ok: true, accessToken: "a2", refreshToken: "r2" });
    const [url, init] = ambil.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://api.test/v1/auth/refresh");
    expect(JSON.parse(String(init.body))).toEqual({ refreshToken: "r1" });
  });
  it("401 berarti sesi ditolak", async () => {
    const hasil = await pemanggilApi("http://api.test/v1", jawab(401, { error: { code: "UNAUTHENTICATED", message: "x" } }) as unknown as typeof fetch)("r1");
    expect(hasil).toEqual({ ok: false, alasan: "ditolak" });
  });
  it("500, 429, jawaban rusak, dan fetch yang gagal dianggap gangguan (sesi tidak dihapus)", async () => {
    for (const ambil of [jawab(500, {}), jawab(429, {}), jawab(200, { data: {} })]) {
      expect(await pemanggilApi("http://api.test/v1", ambil as unknown as typeof fetch)("r1")).toEqual({ ok: false, alasan: "jaringan" });
    }
    const putus = vi.fn(async () => {
      throw new TypeError("fetch failed");
    });
    expect(await pemanggilApi("http://api.test/v1", putus as unknown as typeof fetch)("r1")).toEqual({ ok: false, alasan: "jaringan" });
  });
});

describe("perlindungan lintas situs", () => {
  const h = (isi: Record<string, string>) => new Headers(isi);
  it("lolos bila header khusus ada dan asal sama", () => {
    expect(permintaanSeasal(h({ "x-nandur-csrf": "1", origin: "http://localhost:3000", host: "localhost:3000" }))).toBe(true);
    expect(permintaanSeasal(h({ "x-nandur-csrf": "1", origin: "https://nandur.example", "x-forwarded-host": "nandur.example", host: "10.0.0.1:3000", "sec-fetch-site": "same-origin" }))).toBe(true);
    expect(permintaanSeasal(h({ "x-nandur-csrf": "1", "sec-fetch-site": "same-origin", host: "localhost:3000" }))).toBe(true);
  });
  it("menolak tanpa header khusus", () => {
    expect(permintaanSeasal(h({ origin: "http://localhost:3000", host: "localhost:3000" }))).toBe(false);
  });
  it("menolak asal lain", () => {
    expect(permintaanSeasal(h({ "x-nandur-csrf": "1", origin: "https://jahat.example", host: "localhost:3000" }))).toBe(false);
    expect(permintaanSeasal(h({ "x-nandur-csrf": "1", origin: "http://localhost:3000", host: "localhost:3000", "sec-fetch-site": "cross-site" }))).toBe(false);
    expect(permintaanSeasal(h({ "x-nandur-csrf": "1", origin: "http://localhost:3000", host: "localhost:3000", "sec-fetch-site": "same-site" }))).toBe(false);
    expect(permintaanSeasal(h({ "x-nandur-csrf": "1", origin: "null", host: "localhost:3000" }))).toBe(false);
  });
  it("menolak bila asal tidak bisa dipastikan", () => {
    expect(permintaanSeasal(h({ "x-nandur-csrf": "1", host: "localhost:3000" }))).toBe(false);
  });
});

describe("cookie sesi", () => {
  it("selalu httpOnly dan SameSite", () => {
    expect(opsiCookie(true, 60)).toEqual({ httpOnly: true, sameSite: "lax", secure: true, path: "/", maxAge: 60 });
  });
  it("Secure mengikuti protokol, kecuali dipaksa", () => {
    vi.stubEnv("COOKIE_SECURE", "");
    expect(cookieAman("https")).toBe(true);
    expect(cookieAman("https:")).toBe(true);
    expect(cookieAman("http:")).toBe(false);
    vi.stubEnv("COOKIE_SECURE", "true");
    expect(cookieAman("http")).toBe(true);
    vi.unstubAllEnvs();
  });
  it("akun demo mati di produksi kecuali dinyalakan dengan sengaja", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NANDUR_DEMO_ACCOUNTS", "");
    expect(demoAktif()).toBe(false);
    vi.stubEnv("NANDUR_DEMO_ACCOUNTS", "true");
    expect(demoAktif()).toBe(true);
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NANDUR_DEMO_ACCOUNTS", "");
    expect(demoAktif()).toBe(true);
    vi.stubEnv("NANDUR_DEMO_ACCOUNTS", "false");
    expect(demoAktif()).toBe(false);
    vi.unstubAllEnvs();
  });
});
