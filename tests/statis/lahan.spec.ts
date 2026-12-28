import { expect, test } from "@playwright/test";
import { alamat, awasi, gantiPeran, masukDemo, menu, pastikanBersih, PNG, tegaskan } from "./bantu";

// Cerita Lahan saya pada build statis: semuanya berjalan di peramban, tanpa API.
test("demo statis: lahan diajukan, ditolak, diperbaiki, disetujui; petani melihat status verifikasi", async ({ page }) => {
  const c = await awasi(page);
  const nama = `Kebun Uji ${Date.now()}`;
  const alasan = "Foto batas lahan belum terlihat jelas.";
  await masukDemo(page);

  await menu(page, "Lahan saya").click();
  await page.waitForURL(/\/lahan\/$/);
  await page.getByRole("link", { name: /Tambah lahan/ }).first().click();
  await page.waitForURL(/\/lahan\/baru\/$/);
  await expect(page.getByText("Gunakan berkas contoh", { exact: false }).first()).toBeVisible();

  await page.getByRole("button", { name: "Simpan dan ajukan" }).click();
  await expect(page.getByText("Beri nama lahan", { exact: false })).toBeVisible();

  await page.getByLabel("Nama lahan").fill(nama);
  await page.getByLabel("Provinsi").fill("Jawa Barat");
  await page.getByLabel("Kabupaten atau kota").fill("Cianjur");
  await page.getByLabel("Kecamatan").fill("Cikalongkulon");
  await page.getByLabel("Alamat atau patokan").fill("Desa Contoh, dekat balai desa");
  await page.getByLabel("Garis lintang").fill("-6,7512");
  await page.getByLabel("Garis bujur").fill("107,2034");
  await page.getByLabel("Luas (hektare)").fill("0,5");
  await page.getByLabel("Ketinggian (meter di atas permukaan laut)").fill("650");
  await page.getByLabel("Jenis tanah").fill("Lempung berpasir");
  await page.getByLabel("Pilih foto lahan").setInputFiles({ name: "lahan.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByRole("img", { name: "Foto lahan 1" })).toBeVisible();
  await page.getByLabel("Pilih berkas dokumen").setInputFiles({ name: "surat.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByRole("list", { name: "Dokumen yang sudah diunggah" }).getByText("Sertifikat tanah").first()).toBeVisible();

  // Simpan draf dulu, lalu ajukan dari daftar
  await page.getByRole("button", { name: "Simpan draf" }).click();
  await page.waitForURL(/\/lahan\/\?pesan=tersimpan$/);
  const milik = page.getByRole("listitem").filter({ hasText: nama });
  await expect(milik.getByText("Draf", { exact: true })).toBeVisible();
  await milik.getByRole("button", { name: "Ajukan untuk diperiksa" }).click();
  await tegaskan(page, "Ya, ajukan");
  await page.waitForURL(/\/lahan\/\?pesan=diajukan$/);
  await expect(milik.getByText("Menunggu pemeriksaan", { exact: true })).toBeVisible();

  // Muat ulang: data bertahan di peramban
  await page.reload();
  await expect(milik.getByText("Menunggu pemeriksaan", { exact: true })).toBeVisible();

  await gantiPeran(page, "Admin");
  await menu(page, "Lahan").click();
  await page.waitForURL(/\/admin\/lahan\/$/);
  const antre = page.getByRole("listitem").filter({ hasText: nama });
  await expect(antre.getByRole("img", { name: new RegExp(`Foto 1 lahan ${nama}`) })).toBeVisible();
  await expect(antre.getByRole("link", { name: /Sertifikat tanah/ })).toBeVisible();
  await antre.getByRole("button", { name: "Tolak", exact: true }).click();
  await page.getByRole("dialog").getByLabel("Alasan penolakan (wajib)").fill(alasan);
  await tegaskan(page, "Tolak lahan");
  await expect(antre.getByText("Ditolak", { exact: true })).toBeVisible();

  await gantiPeran(page, "Penanam");
  await menu(page, "Lahan saya").click();
  await page.waitForURL(/\/lahan\/$/);
  await expect(milik.getByText(alasan)).toBeVisible();
  await milik.getByRole("link", { name: /Perbaiki dan ajukan lagi/ }).click();
  await page.waitForURL(/\/lahan\/ubah\/\?id=/);
  await expect(page.getByLabel("Nama lahan")).toHaveValue(nama);
  await page.reload();
  await expect(page.getByLabel("Nama lahan")).toHaveValue(nama);
  await page.getByLabel("Alamat atau patokan").fill("Desa Contoh, dekat balai desa. Batas lahan sudah dipatok.");
  await page.getByRole("button", { name: "Simpan dan ajukan" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Ya, simpan dan ajukan" }).click();
  await page.waitForURL(/\/lahan\/\?pesan=diajukan$/);

  await gantiPeran(page, "Admin");
  await menu(page, "Lahan").click();
  await page.waitForURL(/\/admin\/lahan\/$/);
  await antre.getByRole("button", { name: "Setujui lahan" }).click();
  await tegaskan(page, "Ya, setujui");
  await expect(antre.getByText("Terverifikasi", { exact: true })).toBeVisible();

  await gantiPeran(page, "Penanam");
  await menu(page, "Lahan saya").click();
  await page.waitForURL(/\/lahan\/$/);
  await expect(milik.getByText("Terverifikasi", { exact: true })).toBeVisible();

  // Petani: Lahan saya ada di menu, dan halaman verifikasi menampilkan status akun
  await gantiPeran(page, "Cultivator Online");
  await menu(page, "Lahan saya").click();
  await page.waitForURL(/\/lahan\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "Lahan saya" })).toBeVisible();
  await page.goto(alamat("/petani/verifikasi/"));
  await expect(page.getByRole("heading", { level: 1, name: "Verifikasi akun Cultivator Online" })).toBeVisible();
  await expect(page.getByText("Akun Anda sudah terverifikasi.", { exact: false })).toBeVisible();

  pastikanBersih(c);
});
