import { expect, test } from "@playwright/test";
import { alamat, awasi, gantiPeran, harusBersih, masukDemo } from "./bantu-fitur";

test("monitoring kondisi: tim mencatat kunjungan dengan foto, penanam dan admin melihat hasilnya", async ({ page }) => {
  const catatan = await awasi(page);
  await masukDemo(page);
  await gantiPeran(page, "Tim Monitoring");
  await expect(page.getByRole("heading", { level: 1, name: "Jadwal monitoring" })).toBeVisible();
  await page.getByRole("link", { name: /^Catat kunjungan/ }).first().click();
  await page.waitForURL(/\/monitoring\/catat\/\?kebun=/);

  // Kosong: semua kolom wajib diberi keterangan
  await page.getByRole("button", { name: "Simpan kunjungan" }).click();
  await expect(page.getByText("Tambahkan paling sedikit satu foto.")).toBeVisible();
  await expect(page.getByText("Pilih keadaan kebun.")).toBeVisible();

  // Foto besar dari kamera dikecilkan dan diterima
  const besar = await page.evaluate(async () => {
    const k = document.createElement("canvas"); k.width = 2400; k.height = 1800;
    const c = k.getContext("2d")!; const d = c.createImageData(2400, 1800);
    for (let i = 0; i < d.data.length; i++) d.data[i] = (i * 7919) % 251;
    c.putImageData(d, 0, 0);
    return k.toDataURL("image/jpeg", 0.95).split(",")[1];
  });
  await page.locator("#foto").setInputFiles({ name: "kebun.jpg", mimeType: "image/jpeg", buffer: Buffer.from(besar, "base64") });
  await expect(page.getByRole("button", { name: "Hapus kebun.jpg" })).toBeVisible();
  await page.getByLabel("Pohon yang hidup").fill("99");
  await page.getByRole("radio", { name: "Cukup" }).check();
  await page.getByLabel(/Tinggi rata-rata/).fill("128,5");
  await page.getByLabel("Catatan").fill("Satu pohon mati di sisi utara.");
  await page.getByRole("button", { name: "Simpan kunjungan" }).click();
  await expect(page.getByText("Kebun ini hanya berisi 5 pohon.")).toBeVisible();
  await page.getByLabel("Pohon yang hidup").fill("4");
  await page.getByRole("button", { name: "Simpan kunjungan" }).click();
  await expect(page.getByText("Kunjungan tercatat. Penanam sudah bisa melihat hasilnya.")).toBeVisible();

  await gantiPeran(page, "Admin");
  await page.goto(alamat("/admin/monitoring/"));
  await expect(page.getByText("4 dari 5 pohon hidup")).toBeVisible();

  await gantiPeran(page, "Penanam");
  await page.goto(alamat("/penanam/investasi/?id=00000000-0000-4000-8006-000000000001"));
  const bagian = page.getByRole("region", { name: "Monitoring kondisi" });
  await expect(bagian.getByText("Satu pohon mati di sisi utara.")).toBeVisible();
  await expect(bagian.getByText("Tinggi rata-rata 128,5 cm")).toBeVisible();
  await expect(page.getByRole("region", { name: "Monitoring pekerjaan" })).toBeVisible();
  harusBersih(catatan);
});
