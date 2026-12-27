import { expect, test, type Page } from "@playwright/test";
import { gantiPeran, masukDemo, tegaskan } from "./bantu";

// PNG 1x1 yang sah, untuk foto lahan.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");
const menu = (page: Page, nama: string) => page.getByRole("navigation", { name: "Utama" }).getByRole("link", { name: nama, exact: true });

test("lahan saya: ajukan, ditolak dengan alasan, perbaiki, disetujui", async ({ page }) => {
  const nama = `Kebun Uji ${Date.now()}`;
  const alasan = "Foto batas lahan belum terlihat jelas.";
  await masukDemo(page);

  // Penanam menambah lahan dan mengajukannya
  await menu(page, "Lahan saya").click();
  await page.waitForURL("**/lahan");
  await page.getByRole("link", { name: /Tambah lahan/ }).first().click();
  await page.waitForURL("**/lahan/baru");

  // Isian kosong ditolak di tempat, dengan sebabnya
  await page.getByRole("button", { name: "Simpan dan ajukan" }).click();
  await expect(page.getByText("Beri nama lahan", { exact: false })).toBeVisible();
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.getByLabel("Nama lahan").fill(nama);
  await page.getByLabel("Provinsi").fill("Jawa Barat");
  await page.getByLabel("Kabupaten atau kota").fill("Cianjur");
  await page.getByLabel("Kecamatan").fill("Cikalongkulon");
  await page.getByLabel("Alamat atau patokan").fill("Desa Contoh, dekat balai desa");
  await page.getByLabel("Garis lintang").fill("-6,7512");
  await page.getByLabel("Garis bujur").fill("999");
  await page.getByLabel("Luas (hektare)").fill("0,5");
  await page.getByLabel("Ketinggian (meter di atas permukaan laut)").fill("650");
  await page.getByLabel("Jenis tanah").fill("Lempung berpasir");
  await page.getByRole("button", { name: "Simpan dan ajukan" }).click();
  await expect(page.getByText("Garis bujur di Indonesia antara 95 dan 141.")).toBeVisible();
  await page.getByLabel("Garis bujur").fill("107,2034");

  await page.getByLabel("Pilih foto lahan").setInputFiles({ name: "lahan.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByRole("img", { name: "Foto lahan 1" })).toBeVisible();

  await page.getByRole("button", { name: "Simpan dan ajukan" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Ya, simpan dan ajukan" }).click();
  await page.waitForURL("**/lahan?pesan=diajukan");
  await expect(page.getByText("Lahan sudah diajukan.", { exact: false })).toBeVisible();
  const milik = page.getByRole("listitem").filter({ hasText: nama });
  await expect(milik.getByText("Menunggu pemeriksaan", { exact: true })).toBeVisible();
  await expect(milik.getByRole("link", { name: /Perbaiki|Lanjutkan/ })).toHaveCount(0);

  // Admin menolak dengan alasan
  await gantiPeran(page, "Admin");
  await menu(page, "Lahan").click();
  await page.waitForURL("**/admin/lahan");
  const antre = page.getByRole("listitem").filter({ hasText: nama });
  await expect(antre.getByRole("img", { name: new RegExp(`Foto 1 lahan ${nama}`) })).toBeVisible();
  await antre.getByRole("button", { name: "Tolak", exact: true }).click();
  await page.getByRole("dialog").getByLabel("Alasan penolakan (wajib)").fill(alasan);
  await tegaskan(page, "Tolak lahan");
  await expect(antre.getByText("Ditolak", { exact: true })).toBeVisible();

  // Pemilik melihat alasannya, memperbaiki, dan mengajukan lagi
  await gantiPeran(page, "Penanam");
  await menu(page, "Lahan saya").click();
  await page.waitForURL("**/lahan");
  await expect(milik.getByText(alasan)).toBeVisible();
  await milik.getByRole("link", { name: /Perbaiki dan ajukan lagi/ }).click();
  await page.waitForURL(/\/lahan\/ubah\?id=/);
  await expect(page.getByRole("alert").filter({ hasText: alasan })).toBeVisible();
  await expect(page.getByLabel("Nama lahan")).toHaveValue(nama);
  await expect(page.getByRole("img", { name: "Foto lahan 1" })).toBeVisible();
  await page.getByLabel("Alamat atau patokan").fill("Desa Contoh, dekat balai desa. Batas lahan sudah dipatok.");
  await page.getByRole("button", { name: "Simpan dan ajukan" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Ya, simpan dan ajukan" }).click();
  await page.waitForURL("**/lahan?pesan=diajukan");
  await expect(milik.getByText(alasan)).toHaveCount(0);

  // Admin menyetujui; pemilik melihat "Terverifikasi"
  await gantiPeran(page, "Admin");
  await menu(page, "Lahan").click();
  await page.waitForURL("**/admin/lahan");
  await antre.getByRole("button", { name: "Setujui lahan" }).click();
  await tegaskan(page, "Ya, setujui");
  await expect(antre.getByText("Terverifikasi", { exact: true })).toBeVisible();

  await gantiPeran(page, "Penanam");
  await menu(page, "Lahan saya").click();
  await page.waitForURL("**/lahan");
  await expect(milik.getByText("Terverifikasi", { exact: true })).toBeVisible();
  await expect(milik.getByText("Lahan ini sudah bisa dipakai.", { exact: false })).toBeVisible();
});
