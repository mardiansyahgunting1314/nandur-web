import { expect, test } from "@playwright/test";
import { PAKAI_MOCK, gantiPeran, masukDemo, statistikMock } from "./bantu";

test("tamu dialihkan ke halaman Masuk, lalu kembali ke tujuan yang aman saja", async ({ page }) => {
  await page.goto("/admin/laporan");
  await expect(page).toHaveURL(/\/masuk\?next=%2Fadmin%2Flaporan$/);
  // next berbahaya diabaikan
  await page.goto("/masuk?next=https://jahat.example/curi");
  await page.getByRole("button", { name: "Coba tanpa mendaftar" }).click();
  await page.waitForURL("**/penanam");
  expect(new URL(page.url()).host).toMatch(/^localhost/);
});

test("penjaga peran: penanam tidak bisa membuka area admin, pembeli, atau petani", async ({ page }) => {
  await masukDemo(page);
  for (const jalur of ["/admin", "/admin/buku-dana", "/pembeli/pesanan", "/petani"]) {
    await page.goto(jalur);
    await expect(page).toHaveURL(/\/penanam$/);
  }
  // Tanpa petunjuk peran pun (cookie dihapus), penjaga di halaman tetap menolak.
  const ctx = page.context();
  const sisa = (await ctx.cookies()).filter((c) => c.name !== "nandur_peran");
  await ctx.clearCookies();
  await ctx.addCookies(sisa);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/penanam$/);
  await expect(page.getByRole("heading", { name: "Ringkasan antrean" })).toHaveCount(0);
});

test("cookie sesi httpOnly dan SameSite; permintaan lintas situs ditolak", async ({ page, request }) => {
  await masukDemo(page);
  const cookies = await page.context().cookies();
  for (const nama of ["nandur_at", "nandur_rt"]) {
    const c = cookies.find((x) => x.name === nama);
    expect(c, nama).toBeTruthy();
    expect(c?.httpOnly).toBe(true);
    expect(c?.sameSite).toBe("Lax");
  }
  const tanpaHeader = await request.post("/api/sesi/keluar", { data: {} });
  expect(tanpaHeader.status()).toBe(403);
  const lintas = await request.post("/api/bff/investments", { data: {}, headers: { "x-nandur-csrf": "1", origin: "https://jahat.example" } });
  expect(lintas.status()).toBe(403);
  const tidakTerdaftar = await page.evaluate(async () => (await fetch("/api/bff/admin/ledger", { method: "POST", headers: { "x-nandur-csrf": "1", "content-type": "application/json" }, body: "{}" })).status);
  expect(tidakTerdaftar).toBe(404);
});

test("pembaruan token tahan terhadap permintaan serentak", async ({ page }) => {
  await masukDemo(page);
  const sebelum = PAKAI_MOCK ? await statistikMock() : null;
  // Token akses habis: cookie akses hilang, refresh token masih ada.
  const ctx = page.context();
  const sisa = (await ctx.cookies()).filter((c) => c.name !== "nandur_at");
  await ctx.clearCookies();
  await ctx.addCookies(sisa);
  const status = await page.evaluate(async () => {
    const jalur = ["/penanam", "/paket", "/penanam", "/pasar", "/penanam", "/pohon", "/penanam", "/"];
    return Promise.all(jalur.map(async (j) => (await fetch(j, { redirect: "manual" })).status));
  });
  expect(status).toEqual(status.map(() => 200));
  if (sebelum) {
    const sesudah = await statistikMock();
    expect(sesudah.refreshCalls - sebelum.refreshCalls).toBe(1);
    expect(sesudah.reuseDetected).toBe(sebelum.reuseDetected);
  }
  await page.goto("/penanam");
  await expect(page.getByRole("heading", { name: /^Halo,/ })).toBeVisible();
  // Sesi masih hidup dan bisa dipakai untuk tindakan berikutnya.
  await gantiPeran(page, "Admin");
});

test("keluar menghapus sesi", async ({ page }) => {
  await masukDemo(page);
  await page.getByRole("button", { name: /^Menu akun/ }).click();
  await page.getByRole("button", { name: "Keluar" }).click();
  await page.waitForURL((u) => u.pathname === "/");
  expect((await page.context().cookies()).filter((c) => c.name.startsWith("nandur_"))).toHaveLength(0);
  await page.goto("/penanam");
  await expect(page).toHaveURL(/\/masuk/);
});

test("beranda muat di lebar 360 px tanpa gulir menyamping, dan angka berasal dari API", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const jalur of ["/", "/paket", "/pasar", "/masuk"]) {
    await page.goto(jalur);
    const lebar = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(lebar, jalur).toBeLessThanOrEqual(360);
  }
  await page.goto("/");
  const api = await (await fetch(`${process.env.E2E_API_URL}/stats/public`)).json();
  const tampil = await page.locator("dt", { hasText: "Pohon tertanam" }).locator("xpath=following-sibling::dd").innerText();
  expect(tampil.replace(/\./g, "")).toBe(String(api.data.treesPlanted));
});
