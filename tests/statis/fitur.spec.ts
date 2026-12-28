import { expect, test } from "@playwright/test";
import { alamat, awasi, gantiPeran, harusBersih, masukDemo, menu, tegaskan } from "./bantu-fitur";

// Fitur tahap 2 pada build statis: permintaan pembeli, panduan, akun, dan menu debug.
// Semuanya dijawab oleh backend contoh di peramban; pengawas memastikan tidak ada panggilan ke luar.

test("demo statis: permintaan pembeli dibuat, terlihat oleh petani, lalu ditutup", async ({ page }) => {
  const c = await awasi(page);
  const barang = `Jahe merah uji ${Date.now().toString(36)}`;
  await masukDemo(page);
  await gantiPeran(page, "Pembeli");
  await menu(page, "Permintaan").click();
  await page.waitForURL(/\/pembeli\/permintaan\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Permintaan saya" })).toBeVisible();

  await page.getByLabel("Apa yang Anda cari?").fill(barang);
  await page.getByRole("radio", { name: /Rutin/ }).check();
  // Rutin tanpa keterangan waktu ditolak oleh peramban (kolom wajib), jadi isi dulu.
  await page.getByLabel("Tiap kapan?").fill("Setiap bulan");
  await page.getByLabel("Jumlah", { exact: true }).fill("150");
  await page.getByLabel(/^Harga yang Anda harapkan/).fill("18500");
  await expect(page.getByText("Rp18.500")).toBeVisible();
  await page.getByRole("button", { name: "Buat permintaan" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Permintaan dibuat" })).toBeVisible();
  const milikSaya = page.getByRole("listitem").filter({ hasText: barang });
  await expect(milikSaya).toHaveCount(1);
  await expect(milikSaya.getByText("Dibuka", { exact: true })).toBeVisible();

  // Bertahan setelah muat ulang (tersimpan di peramban).
  await page.reload();
  await expect(page.getByRole("listitem").filter({ hasText: barang })).toHaveCount(1);

  await gantiPeran(page, "Cultivator Online");
  await menu(page, "Permintaan").click();
  await page.waitForURL(/\/petani\/permintaan\/$/);
  const dilihatPetani = page.getByRole("listitem").filter({ hasText: barang });
  await expect(dilihatPetani).toHaveCount(1);
  await expect(dilihatPetani.getByText(/Rp18\.500 per kg/)).toBeVisible();
  await expect(page.getByText("Catat panen contoh dan jual di Pasar", { exact: false })).toBeVisible();

  await gantiPeran(page, "Pembeli");
  await menu(page, "Permintaan").click();
  await page.getByRole("listitem").filter({ hasText: barang }).getByRole("button", { name: "Tutup permintaan" }).click();
  await tegaskan(page, "Ya, tutup");
  await expect(page.getByRole("listitem").filter({ hasText: barang }).getByText("Ditutup", { exact: true })).toBeVisible();

  await gantiPeran(page, "Cultivator Online");
  await menu(page, "Permintaan").click();
  await expect(page.getByRole("heading", { level: 1, name: "Permintaan pembeli" })).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: barang })).toHaveCount(0);
  harusBersih(c);
});

test("demo statis: panduan perawatan bisa disaring", async ({ page }) => {
  const c = await awasi(page);
  await page.goto(alamat("/panduan/"));
  await expect(page.getByRole("heading", { level: 1, name: "Panduan perawatan pohon" })).toBeVisible();
  const kartu = page.getByRole("main").getByRole("heading", { level: 2 });
  await expect(kartu.first()).toBeVisible();
  const semua = await kartu.count();
  expect(semua).toBeGreaterThan(1);

  const tab = page.getByRole("navigation", { name: "Saring menurut jenis perawatan" });
  await tab.getByRole("link", { name: "Pupuk", exact: true }).click();
  await page.waitForURL(/\/panduan\/\?category=PUPUK$/);
  await expect(tab.getByRole("link", { name: "Pupuk", exact: true })).toHaveAttribute("aria-current", "page");
  await expect(kartu.first()).toBeVisible();
  const pupuk = await kartu.count();
  expect(pupuk).toBeGreaterThan(0);
  expect(pupuk).toBeLessThan(semua);

  await tab.getByRole("link", { name: "Pestisida", exact: true }).click();
  await page.waitForURL(/category=PESTISIDA/);
  await expect(page.getByText("Hati-hati dengan bahan kimia.")).toBeVisible();

  // Formulir saringan memuat ulang halaman penuh; tautan langsung dengan query harus tetap bekerja.
  await page.getByLabel("Untuk pohon apa?").selectOption({ index: 1 });
  await page.getByRole("button", { name: "Tampilkan" }).click();
  await page.waitForURL(/species=/);
  expect(page.url()).toContain("category=PESTISIDA");
  await expect(page.getByRole("heading", { level: 1, name: "Panduan perawatan pohon" })).toBeVisible();
  await page.getByRole("link", { name: "Hapus saringan" }).click();
  await expect(kartu).toHaveCount(semua);

  // Dari detail jenis pohon ada jalan ke panduannya.
  await page.goto(alamat("/pohon/detail/?slug=sengon"));
  await page.getByRole("link", { name: /^Panduan perawatan/ }).click();
  await page.waitForURL(/\/panduan\/\?species=sengon$/);
  await expect(kartu.first()).toBeVisible();
  harusBersih(c);
});

test("demo statis: akun demo tidak bisa mengganti kata sandi, dan menu debug aman disalin", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const c = await awasi(page);
  await masukDemo(page);
  await page.getByRole("button", { name: /^Menu akun/ }).click();
  await page.getByRole("banner").getByRole("link", { name: "Profil" }).click();
  await page.waitForURL(/\/akun\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Akun saya" })).toBeVisible();
  // Akun bersama: satu penjelasan, dan formulir kata sandi disembunyikan
  await page.getByRole("navigation", { name: "Bagian akun" }).getByRole("link", { name: "Keamanan" }).click();
  await page.waitForURL(/\/akun\/keamanan\/?$/);
  await expect(page.getByText("Ini akun bersama untuk mencoba NANDUR.", { exact: false })).toBeVisible();
  await expect(page.getByLabel("Kata sandi sekarang")).toHaveCount(0);
  await expect(page.getByText("Akun bersama hanya menampilkan perangkat ini.")).toBeVisible();

  await page.getByRole("button", { name: /^Menu akun/ }).click();
  await page.getByRole("link", { name: "Diagnostik" }).first().click();
  await page.waitForURL(/\/debug\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Diagnostik" })).toBeVisible();
  await expect(page.locator("dt", { hasText: "Versi aplikasi" }).locator("xpath=following-sibling::dd")).toHaveText(/\d+\.\d+\.\d+/);
  await expect(page.locator("dt", { hasText: "Target" }).locator("xpath=following-sibling::dd")).toHaveText("Statis di peramban");
  await expect(page.locator("dt", { hasText: "Data contoh tersimpan" }).locator("xpath=following-sibling::dd")).toHaveText(/\d+ KB|MB/);
  await page.getByRole("button", { name: "Tes koneksi" }).click();
  await expect(page.getByRole("status").filter({ hasText: /Berhasil · \d+ ms/ })).toBeVisible();
  await expect(page.getByRole("list", { name: "Catatan kejadian" }).getByRole("listitem").first()).toBeVisible();

  await page.getByRole("button", { name: "Salin info diagnostik" }).click();
  await expect(page.getByRole("status").filter({ hasText: "Tersalin" })).toBeVisible();
  const salinan = await page.evaluate(() => navigator.clipboard.readText());
  expect(salinan).toContain("Info diagnostik NANDUR");
  expect(salinan).toContain("Peran aktif: Penanam");
  expect(salinan.toLowerCase()).not.toContain("user123"); // jalur /auth/change-password boleh tampil; isi kata sandi tidak
  expect(salinan).not.toMatch(/[^\s@]+@[^\s@]+\.[a-z]{2,}/i);
  expect(salinan).not.toMatch(/\b[A-Za-z0-9_-]{32,}\b/);
  const isi = await page.getByRole("main").innerText();
  expect(isi).not.toContain("demo@nandur.com");
  harusBersih(c);
});

test("beranda: pemilik lahan mendaftar lalu langsung ke Lahan saya", async ({ page }) => {
  await page.goto(alamat("/"));
  await page.getByRole("link", { name: "Daftar sebagai pemilik lahan" }).click();
  await expect(page.getByRole("radio", { name: /Pemilik Lahan/ })).toBeChecked();
  await expect(page.getByRole("radio")).toHaveCount(4);
  await page.getByRole("button", { name: "Lanjut" }).click();
  await page.getByLabel("Nama lengkap").fill("Pemilik Uji");
  await page.getByLabel("Email").fill("pemilik.uji@contoh.test");
  await page.getByLabel("Nomor HP").fill("081200007777");
  await page.getByLabel("Kata sandi", { exact: true }).fill("lahanbaru1");
  await page.getByRole("button", { name: "Buat akun" }).click();
  await page.waitForURL(/\/lahan\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Lahan saya" })).toBeVisible();
});
