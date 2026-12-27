import { expect, test } from "@playwright/test";
import { alurMasuk } from "../bersama/alur-masuk";

const AWALAN = process.env.E2E_STATIS_AWALAN as string;

test("demo statis: daftar, verifikasi petani, lupa kata sandi, ganti kata sandi, semuanya di peramban", async ({ page }) => {
  const keluar: string[] = [];
  const galat: string[] = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.protocol === "data:" || u.protocol === "blob:") return;
    if (!u.pathname.startsWith(`${AWALAN}/`) || u.pathname.includes("/api/") || u.pathname.includes("/v1/")) keluar.push(r.url());
  });
  page.on("console", (m) => m.type() === "error" && galat.push(m.text()));
  page.on("pageerror", (e) => galat.push(String(e)));
  const esc = (j: string) => (j === "/" ? "" : j).replace(/[/]/g, "\\/");
  await alurMasuk(page, (j) => `${AWALAN}${j === "/" ? "" : j}/`, (j) => new RegExp(`${AWALAN}${esc(j)}\\/(\\?.*)?$`));
  // Kode atur ulang tidak tersimpan apa adanya di peramban.
  const simpanan = await page.evaluate(() => JSON.stringify({ ...localStorage, ...sessionStorage }));
  expect(simpanan).not.toMatch(/kebunbaru2|kebunketiga3/);
  expect(keluar).toEqual([]);
  expect(galat).toEqual([]);
});
