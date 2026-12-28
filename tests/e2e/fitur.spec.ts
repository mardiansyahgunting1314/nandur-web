import { expect, test, type Page } from "@playwright/test";
import { gantiPeran, masukDemo, tegaskan } from "./bantu";

const menu = (page: Page, nama: string) => page.getByRole("navigation", { name: "Utama" }).getByRole("link", { name: nama, exact: true });

test("permintaan pembeli: buat, terlihat oleh petani, lalu ditutup", async ({ page }) => {
  const barang = `Jahe merah uji ${Date.now().toString(36)}`;
  await masukDemo(page);
  await gantiPeran(page, "Pembeli");
  await menu(page, "Permintaan").click();
  await page.waitForURL("**/pembeli/permintaan");
  await expect(page.getByRole("heading", { level: 1, name: "Permintaan saya" })).toBeVisible();

  // Harga harus angka bulat; pratinjau rupiah tampil saat mengetik, tanpa hitungan total.
  await page.getByLabel("Apa yang Anda cari?").fill(barang);
  await page.getByRole("radio", { name: /Rutin/ }).check();
  await page.getByLabel("Tiap kapan?").fill("Setiap bulan");
  await page.getByLabel("Jumlah", { exact: true }).fill("150");
  await page.getByLabel(/^Harga yang Anda harapkan/).fill("18500");
  await expect(page.getByText("Rp18.500").first()).toBeVisible();
  await page.getByLabel(/^Ciri yang Anda inginkan/).fill("Rimpang tua, bersih dari tanah.");
  await page.getByRole("button", { name: "Buat permintaan" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Permintaan dibuat" })).toBeVisible();
  const milikSaya = page.getByRole("listitem").filter({ hasText: barang });
  await expect(milikSaya).toHaveCount(1);
  await expect(milikSaya.getByText("Dibuka", { exact: true })).toBeVisible();
  await expect(milikSaya.getByText("Rutin: Setiap bulan")).toBeVisible();

  await gantiPeran(page, "Cultivator Online");
  await menu(page, "Permintaan").click();
  await page.waitForURL("**/petani/permintaan");
  const dilihatPetani = page.getByRole("listitem").filter({ hasText: barang });
  await expect(dilihatPetani).toHaveCount(1);
  await expect(dilihatPetani.getByText(/Rp18\.500 per kg/)).toBeVisible();
  await expect(dilihatPetani.getByRole("button")).toHaveCount(0);

  await gantiPeran(page, "Pembeli");
  await page.goto("/pembeli/permintaan");
  await page.getByRole("listitem").filter({ hasText: barang }).getByRole("button", { name: "Tutup permintaan" }).click();
  await tegaskan(page, "Ya, tutup");
  const ditutup = page.getByRole("listitem").filter({ hasText: barang });
  await expect(ditutup.getByText("Ditutup", { exact: true })).toBeVisible();
  await expect(ditutup.getByRole("button", { name: "Tutup permintaan" })).toHaveCount(0);

  await gantiPeran(page, "Cultivator Online");
  await page.goto("/petani/permintaan");
  await expect(page.getByRole("heading", { level: 1, name: "Permintaan pembeli" })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: barang })).toHaveCount(0);
});

test("panduan perawatan: terbuka tanpa masuk dan bisa disaring", async ({ page }) => {
  await page.goto("/panduan");
  await expect(page.getByRole("heading", { level: 1, name: "Panduan perawatan pohon" })).toBeVisible();
  const kartu = page.getByRole("main").getByRole("heading", { level: 2 });
  const semua = await kartu.count();
  expect(semua).toBeGreaterThan(1);
  await expect(page.getByText("Takaran").first()).toBeVisible();

  await page.getByRole("navigation", { name: "Saring menurut jenis perawatan" }).getByRole("link", { name: "Pupuk", exact: true }).click();
  await page.waitForURL(/category=PUPUK/);
  await expect(page.getByRole("navigation", { name: "Saring menurut jenis perawatan" }).getByRole("link", { name: "Pupuk", exact: true })).toHaveAttribute("aria-current", "page");
  const pupuk = await kartu.count();
  expect(pupuk).toBeGreaterThan(0);
  expect(pupuk).toBeLessThan(semua);

  await page.getByRole("navigation", { name: "Saring menurut jenis perawatan" }).getByRole("link", { name: "Pestisida", exact: true }).click();
  await page.waitForURL(/category=PESTISIDA/);
  await expect(page.getByText("Hati-hati dengan bahan kimia.")).toBeVisible();

  await page.getByLabel("Untuk pohon apa?").selectOption({ index: 1 });
  await page.getByRole("button", { name: "Tampilkan" }).click();
  await page.waitForURL(/species=/);
  expect(page.url()).toContain("category=PESTISIDA");
  await page.getByRole("link", { name: "Hapus saringan" }).click();
  await expect(kartu).toHaveCount(semua);
});

test("akun: profil tampil, dan akun demo tidak bisa mengganti kata sandi", async ({ page }) => {
  await masukDemo(page);
  await page.getByRole("button", { name: /^Menu akun/ }).click();
  await page.getByRole("banner").getByRole("link", { name: "Profil" }).click();
  await page.waitForURL("**/akun");
  await expect(page.getByRole("heading", { level: 1, name: "Akun saya" })).toBeVisible();
  await expect(page.getByText("demo@nandur.com")).toBeVisible();
  // Akun bersama: satu penjelasan, dan formulir kata sandi disembunyikan
  await page.getByRole("navigation", { name: "Bagian akun" }).getByRole("link", { name: "Keamanan" }).click();
  await page.waitForURL(/\/akun\/keamanan\/?$/);
  await expect(page.getByText("Ini akun bersama untuk mencoba NANDUR.", { exact: false })).toBeVisible();
  await expect(page.getByLabel("Kata sandi sekarang")).toHaveCount(0);
  await expect(page.getByText("Akun bersama hanya menampilkan perangkat ini.")).toBeVisible();
});

test("menu debug: versi, tes koneksi, catatan, dan salinan tanpa data rahasia", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await masukDemo(page);
  await page.getByRole("button", { name: /^Menu akun/ }).click();
  await page.getByRole("link", { name: "Diagnostik" }).first().click();
  await page.waitForURL("**/debug");
  await expect(page.getByRole("heading", { level: 1, name: "Diagnostik" })).toBeVisible();
  const versi = page.locator("dt", { hasText: "Versi aplikasi" }).locator("xpath=following-sibling::dd");
  await expect(versi).toHaveText(/\d+\.\d+\.\d+/);
  await expect(page.locator("dt", { hasText: "Peran aktif" }).locator("xpath=following-sibling::dd")).toContainText("Penanam");

  await page.getByRole("button", { name: "Tes koneksi" }).click();
  await expect(page.getByRole("status").filter({ hasText: /Berhasil · \d+ ms/ })).toBeVisible();
  await expect(page.getByRole("list", { name: "Catatan kejadian" }).getByRole("listitem").first()).toBeVisible();

  await page.getByRole("button", { name: "Salin info diagnostik" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Tersalin" })).toBeVisible();
  const salinan = await page.evaluate(() => navigator.clipboard.readText());
  expect(salinan).toContain("Info diagnostik NANDUR");
  expect(salinan).toMatch(/Versi: \d+\.\d+\.\d+/);
  expect(salinan).toContain("Peran aktif: Penanam");
  expect(salinan.toLowerCase()).not.toContain("user123"); // jalur /auth/change-password boleh tampil; isi kata sandi tidak
  expect(salinan).not.toMatch(/[^\s@]+@[^\s@]+\.[a-z]{2,}/i);
  expect(salinan).not.toMatch(/eyJ[A-Za-z0-9_-]{10,}/);
  expect(salinan).not.toMatch(/\b[A-Za-z0-9_-]{32,}\b/);
  // Halaman debug sendiri juga tidak menampilkan email atau token.
  const isi = await page.getByRole("main").innerText();
  expect(isi).not.toContain("demo@nandur.com");
  expect(isi.toLowerCase()).not.toContain("user123");

  await page.getByRole("button", { name: "Hapus catatan" }).click();
  await expect(page.getByText("Belum ada catatan.", { exact: false })).toBeVisible();
});
