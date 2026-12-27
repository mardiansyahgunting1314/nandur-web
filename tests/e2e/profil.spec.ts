import { expect, test } from "@playwright/test";
import { alurProfil } from "../bersama/alur-profil";

const esc = (j: string) => j.replace(/[/]/g, "\\/");
const pola = (j: string) => new RegExp(`${esc(j)}(\\?.*)?$`);

test("profil: menu dengan papan ketik, foto, alamat, notifikasi, dan perangkat yang masuk", async ({ page, browser, baseURL }) => {
  const { email, daftar } = await alurProfil(page, (j) => j, pola);

  // Perangkat kedua masuk dengan akun yang sama, lalu dikeluarkan dari perangkat pertama
  const lain = await browser.newContext({ baseURL, userAgent: "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36" });
  const p2 = await lain.newPage();
  await p2.goto("/masuk");
  await p2.getByLabel("Email").fill(email);
  await p2.getByLabel("Kata sandi", { exact: true }).fill("kebunlama1");
  await p2.getByRole("button", { name: "Masuk", exact: true }).click();
  await p2.waitForURL(pola("/pembeli/pesanan"));

  await page.reload();
  await expect(daftar.getByRole("listitem")).toHaveCount(2);
  await expect(daftar.getByText("Chrome di Android")).toBeVisible();
  await daftar.getByRole("button", { name: /^Keluarkan Chrome di Android/ }).click();
  await expect(page.getByText("Chrome di Android sudah dikeluarkan.")).toBeVisible();
  await expect(daftar.getByRole("listitem")).toHaveCount(1);

  // Perangkat yang dikeluarkan langsung diminta masuk lagi, dengan pesan yang jelas
  await p2.goto("/akun");
  await p2.waitForURL(/\/masuk/);
  await expect(p2.getByRole("heading", { level: 1 })).toBeVisible();

  // Masuk lagi di perangkat kedua, lalu "Keluarkan semua perangkat lain"
  await p2.getByLabel("Email").fill(email);
  await p2.getByLabel("Kata sandi", { exact: true }).fill("kebunlama1");
  await p2.getByRole("button", { name: "Masuk", exact: true }).click();
  await p2.waitForURL(/\/(akun|pembeli)/);
  await page.reload();
  await expect(daftar.getByRole("listitem")).toHaveCount(2);
  await page.getByRole("button", { name: "Keluarkan semua perangkat lain" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Ya, keluarkan" }).click();
  await expect(page.getByText("Semua perangkat lain sudah dikeluarkan.")).toBeVisible();
  await expect(daftar.getByRole("listitem")).toHaveCount(1);

  // Ganti kata sandi: perangkat ini tetap masuk dan halaman berikutnya tetap terbuka
  await page.getByLabel("Kata sandi sekarang").fill("kebunlama1");
  await page.getByLabel("Kata sandi baru").fill("kebunbaru2");
  await page.getByRole("button", { name: "Ganti kata sandi" }).click();
  await expect(page.getByText("Kata sandi sudah diganti.")).toBeVisible();
  await page.goto("/akun");
  await expect(page.getByRole("heading", { level: 1, name: "Akun saya" })).toBeVisible();
  await page.goto("/pembeli/pesanan");
  await expect(page.locator("main h1").first()).toBeVisible();
  await expect(page).toHaveURL(/pembeli\/pesanan/);
  await lain.close();
});
