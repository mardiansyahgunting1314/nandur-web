import { expect, test } from "@playwright/test";

// Regresi: tombol Masuk yang ditekan sebelum skrip siap memuat ulang halaman dan menaruh kata sandi di alamat.
test("tombol Masuk mati sampai halaman siap, lalu berfungsi", async ({ page }) => {
  let lepas = () => {};
  const tahan = new Promise<void>((r) => (lepas = r));
  await page.route("**/_next/static/**/*.js", async (r) => {
    await tahan;
    await r.continue();
  });
  await page.goto("/masuk", { waitUntil: "commit" });
  const tombol = page.getByRole("button", { name: "Masuk", exact: true });
  await expect(tombol).toBeDisabled();
  await expect(page.getByRole("button", { name: "Coba tanpa mendaftar" })).toBeDisabled();
  await tombol.click({ force: true });
  expect(new URL(page.url()).search).toBe("");
  lepas();
  await page.getByLabel("Email").fill("demo@nandur.com");
  await page.getByLabel("Kata sandi", { exact: true }).fill("user123");
  await tombol.click();
  await page.waitForURL(/\/penanam$/);
  await page.reload();
  await expect(page.getByRole("button", { name: /^Menu akun/ })).toBeVisible();
});
