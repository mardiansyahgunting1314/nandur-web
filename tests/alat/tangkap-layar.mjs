// Mengambil tangkapan layar halaman kunci ke docs/screenshots.
// Pakai: BASE_URL=http://localhost:3000 node tests/alat/tangkap-layar.mjs [folder-keluaran]
// Butuh API (atau mock: `npm run mock`) dengan mode demo menyala.
import { chromium } from "@playwright/test";
import { mkdirSync } from "node:fs";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const KELUAR = process.argv[2] ?? "docs/screenshots";
mkdirSync(KELUAR, { recursive: true });

const browser = await chromium.launch();

async function sesi(lebar, tinggi, peran) {
  const ctx = await browser.newContext({ viewport: { width: lebar, height: tinggi }, deviceScaleFactor: 1, reducedMotion: "reduce" });
  const page = await ctx.newPage();
  if (peran) {
    await page.goto(`${BASE}/masuk`);
    await page.getByRole("button", { name: "Masuk dengan akun demo" }).click();
    await page.waitForURL("**/penanam");
    if (peran !== "Penanam") {
      await page.getByRole("group", { name: "Ganti peran" }).getByRole("button", { name: peran }).click();
      await page.waitForURL((u) => !u.pathname.startsWith("/penanam"));
    }
  }
  return { ctx, page };
}

async function potret(page, jalur, nama, penuh = true) {
  await page.goto(`${BASE}${jalur}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${KELUAR}/${nama}.png`, fullPage: penuh });
  console.log("tersimpan", nama);
}

async function tautanPertama(page, jalur, pola) {
  await page.goto(`${BASE}${jalur}`, { waitUntil: "networkidle" });
  return page.locator(`a[href^="${pola}"]`).first().getAttribute("href");
}

{
  const { ctx, page } = await sesi(1280, 900);
  await potret(page, "/", "beranda");
  const paket = await tautanPertama(page, "/paket", "/paket/");
  await potret(page, "/paket", "paket");
  if (paket) await potret(page, paket, "detail-paket");
  await potret(page, "/pasar", "pasar");
  await potret(page, "/masuk", "masuk");
  await ctx.close();
}
{
  const { ctx, page } = await sesi(390, 844);
  await potret(page, "/", "beranda-390");
  const paket = await tautanPertama(page, "/paket", "/paket/");
  if (paket) await potret(page, paket, "detail-paket-390");
  await ctx.close();
}
{
  const { ctx, page } = await sesi(1280, 900, "Penanam");
  await potret(page, "/penanam", "ringkasan-penanam");
  const inv = await page.locator('a[href^="/penanam/investasi/"]:not([href$="/bayar"])').first().getAttribute("href");
  if (inv) await potret(page, inv, "detail-investasi");
  const paket = await tautanPertama(page, "/paket", "/paket/");
  if (paket) await potret(page, paket.replace("/paket/", "/penanam/tanam/"), "tanam");
  await ctx.close();
}
{
  const { ctx, page } = await sesi(390, 844, "Penanam");
  await potret(page, "/penanam", "ringkasan-penanam-390");
  const inv = await page.locator('a[href^="/penanam/investasi/"]:not([href$="/bayar"])').first().getAttribute("href");
  if (inv) await potret(page, inv, "detail-investasi-390");
  await ctx.close();
}
{
  const { ctx, page } = await sesi(1280, 900, "Admin");
  await potret(page, "/admin", "ringkasan-admin");
  await potret(page, "/admin/laporan?status=SUBMITTED", "admin-laporan");
  await potret(page, "/admin/investasi", "admin-investasi");
  await potret(page, "/admin/lahan?status=SUBMITTED", "admin-lahan");
  await ctx.close();
}
{
  const { ctx, page } = await sesi(390, 844, "Admin");
  await potret(page, "/admin", "ringkasan-admin-390");
  await ctx.close();
}
{
  const { ctx, page } = await sesi(1280, 900, "Pembeli");
  await potret(page, "/pembeli/pesanan", "pesanan-pembeli");
  await ctx.close();
}
{
  const { ctx, page } = await sesi(1280, 900, "Cultivator Online");
  await potret(page, "/petani", "ringkasan-petani");
  await ctx.close();
}
await browser.close();
