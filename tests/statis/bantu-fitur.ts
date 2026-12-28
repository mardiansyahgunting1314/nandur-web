import { expect, type Page } from "@playwright/test";

// Pembantu untuk tes fitur pada build statis. Sama gunanya dengan pembantu di cerita.spec.ts,
// dipisah supaya bisa dipakai oleh lebih dari satu berkas tes.
export const ASAL = process.env.E2E_STATIS_ASAL as string;
export const AWALAN = process.env.E2E_STATIS_AWALAN as string;
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

export const alamat = (jalur: string) => `${AWALAN}${jalur}`;

export type Catatan = { keluar: string[]; galatKonsol: string[]; gagal: string[] };

/** Pasang pengawas: permintaan ke luar situs statis, galat konsol, dan jawaban 4xx/5xx. */
export async function awasi(page: Page): Promise<Catatan> {
  const c: Catatan = { keluar: [], galatKonsol: [], gagal: [] };
  await page.route("https://tile.openstreetmap.org/**", (r) => r.fulfill({ status: 200, contentType: "image/png", body: PNG }));
  page.on("request", (req) => {
    const u = new URL(req.url());
    if (u.protocol === "data:" || u.protocol === "blob:") return;
    if (u.origin === ASAL && u.pathname.startsWith(`${AWALAN}/`) && !u.pathname.includes("/api/") && !u.pathname.includes("/v1/")) return;
    if (u.hostname === "tile.openstreetmap.org") return;
    c.keluar.push(req.url());
  });
  page.on("response", (res) => {
    if (res.status() >= 400) c.gagal.push(`${res.status()} ${res.url()}`);
  });
  page.on("console", (m) => {
    if (m.type() === "error") c.galatKonsol.push(m.text());
  });
  page.on("pageerror", (e) => c.galatKonsol.push(String(e)));
  return c;
}

export function harusBersih(c: Catatan) {
  expect(c.keluar, "tidak boleh ada permintaan ke luar situs statis").toEqual([]);
  expect(c.gagal, "tidak boleh ada jawaban gagal").toEqual([]);
  expect(c.galatKonsol, "tidak boleh ada galat di konsol").toEqual([]);
}

export async function masukDemo(page: Page) {
  await page.goto(alamat("/masuk/"));
  await page.getByRole("button", { name: "Coba tanpa mendaftar" }).click();
  await page.waitForURL(`**${AWALAN}/penanam/`);
}

export async function gantiPeran(page: Page, peran: "Penanam" | "Cultivator Online" | "Pembeli" | "Admin" | "Tim Monitoring") {
  const beranda = { Penanam: "/penanam/", "Cultivator Online": "/petani/", Pembeli: "/pembeli/pesanan/", Admin: "/admin/", "Tim Monitoring": "/monitoring/" }[peran];
  await page.getByRole("button", { name: /^Menu akun/ }).click();
  await page.getByRole("group", { name: "Ganti peran" }).getByRole("button", { name: peran, exact: true }).click();
  await page.waitForURL(`**${AWALAN}${beranda}`);
  await expect(page.getByRole("button", { name: new RegExp(`^Menu akun: .*, ${peran}$`) })).toBeVisible();
}

export async function tegaskan(page: Page, teksYa: string | RegExp) {
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: teksYa }).click();
  await expect(dialog).toBeHidden();
}

export const menu = (page: Page, nama: string) => page.getByRole("navigation", { name: "Utama" }).getByRole("link", { name: nama, exact: true });
