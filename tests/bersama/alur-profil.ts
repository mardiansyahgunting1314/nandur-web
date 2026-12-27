import { expect, type Page } from "@playwright/test";

// Profil untuk kedua target: menu profil dengan papan ketik, bagian akun beralamat sendiri,
// foto profil, alamat, notifikasi, dan daftar perangkat. Dijalankan dengan akun baru (bukan akun bersama).
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

export async function daftarAkun(page: Page, alamat: (j: string) => string, pola: (j: string) => RegExp, email: string, sandi: string) {
  await page.goto(alamat("/daftar"));
  await page.getByRole("radio", { name: /Membeli hasil panen/ }).check();
  await page.getByRole("button", { name: "Lanjut" }).click();
  await page.getByLabel("Nama lengkap").fill("Pembeli Uji");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Nomor HP").fill("081200008888");
  await page.getByLabel("Kata sandi", { exact: true }).fill(sandi);
  await page.getByRole("button", { name: "Buat akun" }).click();
  await page.waitForURL(pola("/pembeli/pesanan"));
}

export async function alurProfil(page: Page, alamat: (j: string) => string, pola: (j: string) => RegExp) {
  const email = `pembeli.uji.${Date.now().toString(36)}@contoh.test`;
  await daftarAkun(page, alamat, pola, email, "kebunlama1");

  // Menu profil dengan papan ketik: Enter membuka, Esc menutup dan fokus kembali, Tab mencapai isinya
  const tombol = page.getByRole("button", { name: /^Menu akun: Pembeli Uji, Pembeli$/ });
  await tombol.focus();
  await page.keyboard.press("Enter");
  await expect(tombol).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Escape");
  await expect(tombol).toHaveAttribute("aria-expanded", "false");
  await expect(tombol).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("banner").getByRole("link", { name: "Profil" })).toBeFocused();
  await expect(page.getByRole("banner").getByRole("button", { name: "Keluar" })).toBeVisible();
  // Klik di luar menutup
  const layar = page.viewportSize() as { width: number; height: number };
  await page.mouse.click(8, layar.height - 8);
  await expect(tombol).toHaveAttribute("aria-expanded", "false");
  await tombol.click();
  await page.getByRole("banner").getByRole("link", { name: "Profil" }).click();
  await page.waitForURL(pola("/akun"));

  // Profil: simpan hanya aktif bila ada perubahan; alamat tersimpan
  const simpan = page.getByRole("button", { name: "Simpan perubahan" });
  await expect(simpan).toBeDisabled();
  await page.getByLabel("Alamat (boleh kosong)").fill("Jl. Contoh No. 5, Sleman");
  await expect(simpan).toBeEnabled();
  await simpan.click();
  await expect(page.getByText("Profil tersimpan.")).toBeVisible();
  await expect(simpan).toBeDisabled();
  await expect(page.getByLabel("Alamat (boleh kosong)")).toHaveValue("Jl. Contoh No. 5, Sleman");
  await expect(page.getByText(email)).toBeVisible();

  // Foto profil: unggah, tampil di kepala halaman, lalu hapus
  await page.getByLabel("Pilih foto profil").setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: PNG });
  await expect(page.getByText("Foto profil diganti.")).toBeVisible();
  await expect(tombol.locator("img")).toBeVisible();
  expect(await tombol.locator("img").evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  await page.getByRole("button", { name: "Hapus foto" }).click();
  await expect(page.getByText("Foto profil dihapus.")).toBeVisible();
  await expect(tombol.locator("img")).toHaveCount(0);

  // Tiap bagian punya alamat sendiri
  const bagian = page.getByRole("navigation", { name: "Bagian akun" });
  await bagian.getByRole("link", { name: "Hak akses" }).click();
  await page.waitForURL(pola("/akun/hak-akses"));
  await expect(page.getByRole("heading", { name: "Yang bisa Anda lakukan sebagai Pembeli" })).toBeVisible();
  await expect(bagian.getByRole("link", { name: "Hak akses" })).toHaveAttribute("aria-current", "page");

  // Notifikasi: saklar bisa dipakai dengan papan ketik dan tersimpan
  await bagian.getByRole("link", { name: "Notifikasi" }).click();
  await page.waitForURL(pola("/akun/notifikasi"));
  const pasar = page.getByRole("switch", { name: "Pasar dan pesanan" });
  await expect(pasar).toHaveAttribute("aria-checked", "true");
  await expect(page.getByRole("button", { name: "Simpan perubahan" })).toBeDisabled();
  await pasar.focus();
  await page.keyboard.press("Space");
  await expect(pasar).toHaveAttribute("aria-checked", "false");
  await page.getByRole("button", { name: "Simpan perubahan" }).click();
  await expect(page.getByText("Pengaturan notifikasi tersimpan.")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("switch", { name: "Pasar dan pesanan" })).toHaveAttribute("aria-checked", "false");
  await expect(page.getByRole("switch", { name: "Laporan kebun" })).toHaveAttribute("aria-checked", "true");

  // Keamanan: perangkat ini ditandai
  await bagian.getByRole("link", { name: "Keamanan" }).click();
  await page.waitForURL(pola("/akun/keamanan"));
  const daftar = page.getByRole("list", { name: "Perangkat yang sedang masuk" });
  await expect(daftar.getByText("Perangkat ini")).toBeVisible();
  return { email, daftar };
}
