import { expect, test, type Page } from "@playwright/test";
import { alamat, AWALAN } from "./bantu";

// Regresi: "setelah masuk langsung kembali ke halaman masuk".
const beranda = new RegExp(`${AWALAN}/penanam/`);

async function isiMasuk(page: Page) {
  await page.getByLabel("Email").fill("demo@nandur.com");
  await page.getByLabel("Kata sandi", { exact: true }).fill("user123");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
}

test("skrip halaman lambat: formulir baru tampil saat siap, lalu tetap masuk", async ({ page }) => {
  let lepas = () => {};
  const tahan = new Promise<void>((r) => (lepas = r));
  await page.route("**/*.js", async (r) => {
    await tahan;
    await r.continue();
  });
  await page.goto(alamat("/masuk/"), { waitUntil: "commit" });
  const tombol = page.getByRole("button", { name: "Masuk", exact: true });
  // Pada build statis formulir baru tampil setelah skrip berjalan, jadi tidak ada tombol yang bisa salah ditekan.
  await page.waitForTimeout(500);
  expect(await tombol.count()).toBe(0);
  lepas();
  await isiMasuk(page);
  await page.waitForURL(beranda);
});

test("penyimpanan peramban penuh: tetap masuk setelah halaman dimuat ulang", async ({ page }) => {
  await page.goto(alamat("/masuk/"));
  await page.evaluate(() => {
    let i = 0;
    for (const n of [100_000, 1_000, 10]) {
      try {
        for (;;) localStorage.setItem(`penuh${i++}`, "x".repeat(n));
      } catch {
        // penuh untuk ukuran ini
      }
    }
  });
  await isiMasuk(page);
  await page.waitForURL(beranda);
  await page.reload();
  await expect(page.getByRole("button", { name: /^Menu akun/ })).toBeVisible();
  expect(page.url()).toMatch(beranda);
});

test("dua tab: tab dengan sesi lama tidak mengeluarkan tab yang baru masuk", async ({ page, context }) => {
  await page.goto(alamat("/masuk/"));
  await isiMasuk(page);
  await page.waitForURL(beranda);
  const kedua = await context.newPage();
  await kedua.goto(alamat("/masuk/"));
  await kedua.evaluate(() => localStorage.setItem("nandur-demo:sesi", JSON.stringify({ akses: "lama", segar: "lama" })));
  await kedua.goto(alamat("/masuk/"));
  await isiMasuk(kedua);
  await kedua.waitForURL(beranda);
  await page.waitForTimeout(500);
  await kedua.reload();
  await expect(kedua.getByRole("button", { name: /^Menu akun/ })).toBeVisible();
  expect(kedua.url()).toMatch(beranda);
});
