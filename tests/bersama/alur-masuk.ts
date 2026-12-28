import { expect, type Page } from "@playwright/test";

// Alur akun yang sama untuk kedua target (server melawan mock kontrak, dan demo statis):
// daftar 2 langkah -> verifikasi petani -> keluar -> lupa kata sandi 3 langkah -> masuk dengan sandi baru
// -> ganti kata sandi di Akun. `alamat` mengubah jalur logis menjadi alamat pada target itu.
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

export async function alurMasuk(page: Page, alamat: (jalur: string) => string, pola: (jalur: string) => RegExp) {
  const email = `petani.uji.${Date.now().toString(36)}@contoh.test`;

  // Masuk: tautan lupa kata sandi dan daftar ada, kata sandi bisa dilihat
  await page.goto(alamat("/masuk"));
  await expect(page.getByText(/demo/i)).toHaveCount(0);
  await expect(page.locator("main").getByText("Versi pratinjau. Data berupa contoh dan pembayaran berupa simulasi.")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Tanam pohon, pantau dari mana saja.");
  await page.getByLabel("Kata sandi", { exact: true }).fill("rahasia");
  await page.getByRole("button", { name: "Lihat", exact: true }).click();
  await expect(page.getByLabel("Kata sandi", { exact: true })).toHaveAttribute("type", "text");
  await expect(page.getByRole("link", { name: "Lupa kata sandi?" })).toBeVisible();
  await page.getByRole("link", { name: "Daftar", exact: true }).click();
  await page.waitForURL(pola("/daftar"));

  // Daftar langkah 1: pilih peran; langkah 2: data + syarat kata sandi
  await expect(page.getByText("Langkah 1 dari 2")).toBeVisible();
  await page.getByRole("radio", { name: /Petani \/ Pekerja/ }).check();
  await page.getByRole("button", { name: "Lanjut" }).click();
  await expect(page.getByText(/Langkah 2 dari 2 · mendaftar sebagai Petani \/ Pekerja Pertanian/)).toBeVisible();
  await page.getByLabel("Nama lengkap").fill("Petani Uji");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Nomor HP").fill("081200009999");
  const sandi = page.getByLabel("Kata sandi", { exact: true });
  await sandi.fill("pendek");
  await expect(page.getByText("Minimal 8 karakter (belum terpenuhi)")).toBeAttached();
  // Kembali tidak menghapus isian
  await page.getByRole("button", { name: "Kembali" }).click();
  await expect(page.getByRole("radio", { name: /Petani \/ Pekerja/ })).toBeChecked();
  await page.getByRole("button", { name: "Lanjut" }).click();
  await expect(page.getByLabel("Nama lengkap")).toHaveValue("Petani Uji");
  await page.getByLabel("Kata sandi", { exact: true }).fill("kebunlama1");
  await expect(page.getByText("Ada angka (terpenuhi)")).toBeAttached();
  await page.getByRole("button", { name: "Buat akun" }).click();
  await page.waitForURL(pola("/petani"));

  // Verifikasi petani: akun baru belum diverifikasi
  await page.getByRole("link", { name: /verifikasi/i }).first().click();
  await page.waitForURL(pola("/petani/verifikasi"));
  await page.getByLabel("NIK (16 angka)").fill("3200000000000001");
  await page.locator('input[type="file"]').first().setInputFiles({ name: "ktp.png", mimeType: "image/png", buffer: PNG });
  await page.getByLabel("Nama bank").fill("Bank Contoh");
  await page.getByLabel("Nomor rekening").fill("1234567890");
  await page.getByLabel("Nama pemilik rekening").fill("Petani Uji");
  await expect(page.getByRole("button", { name: /Ganti foto/ })).toBeVisible();
  await page.getByRole("button", { name: /Kirim/ }).click();
  await expect(page.getByText(/Menunggu|sedang diperiksa/i).first()).toBeVisible();

  // Keluar, lalu lupa kata sandi
  await page.getByRole("button", { name: /^Menu akun/ }).click();
  await page.getByRole("button", { name: "Keluar" }).click();
  await page.waitForURL(pola("/"));
  await page.goto(alamat("/masuk"));
  await page.getByLabel("Email").fill(email);
  await page.getByRole("link", { name: "Lupa kata sandi?" }).click();
  await page.waitForURL(/lupa-sandi/);
  await expect(page.getByText("Langkah 1 dari 3")).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue(email);
  await page.getByRole("button", { name: "Kirim kode" }).click();
  await expect(page.getByText("Langkah 2 dari 3")).toBeVisible();
  await expect(page.getByText("Versi pratinjau: email belum dikirim.")).toBeVisible();
  const kode = (await page.locator("strong.angka").innerText()).trim();
  expect(kode).toMatch(/^\d{6}$/);
  await expect(page.getByText(/Kirim ulang dalam \d+ detik/)).toBeVisible();

  // Kode salah: kembali ke langkah 2 dengan sebab dan langkah berikutnya
  const salah = kode === "000000" ? "111111" : "000000";
  await page.getByLabel("Kode 6 angka").fill(salah);
  await page.getByRole("button", { name: "Lanjut" }).click();
  await expect(page.getByText("Langkah 3 dari 3")).toBeVisible();
  await page.getByLabel("Kata sandi baru").fill("kebunbaru2");
  await page.getByRole("button", { name: "Simpan kata sandi" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("Kode salah atau sudah kedaluwarsa");
  // Tempel kode dengan spasi: hanya angka yang diambil
  await page.getByLabel("Kode 6 angka").fill(`${kode.slice(0, 3)} ${kode.slice(3)}`);
  await expect(page.getByLabel("Kode 6 angka")).toHaveValue(kode);
  await page.getByRole("button", { name: "Lanjut" }).click();
  await page.getByLabel("Kata sandi baru").fill("kebunbaru2");
  await page.getByRole("button", { name: "Simpan kata sandi" }).click();
  await page.waitForURL(/\/masuk\/?\?pesan=sandi-baru/);
  await expect(page.getByText("Kata sandi baru tersimpan.")).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue(email);

  // Sandi lama ditolak, sandi baru diterima
  await page.getByLabel("Kata sandi", { exact: true }).fill("kebunlama1");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("tidak cocok");
  await page.getByLabel("Kata sandi", { exact: true }).fill("kebunbaru2");
  await page.getByRole("button", { name: "Masuk", exact: true }).click();
  await page.waitForURL(pola("/petani"));

  // Ganti kata sandi di Akun: sandi sekarang salah ditolak di dekat isiannya, lalu berhasil dan tetap masuk
  await page.goto(alamat("/akun/keamanan"));
  await page.getByLabel("Kata sandi sekarang").fill("bukan-sandi-saya1");
  await page.getByLabel("Kata sandi baru").fill("kebunketiga3");
  await page.getByRole("button", { name: /Ganti kata sandi/ }).click();
  await expect(page.locator("#sandi-lama-galat")).toBeVisible();
  await page.getByLabel("Kata sandi sekarang").fill("kebunbaru2");
  await page.getByRole("button", { name: /Ganti kata sandi/ }).click();
  await expect(page.getByText("Kata sandi sudah diganti.")).toBeVisible();
  await page.goto(alamat("/petani"));
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Petani Uji");

  // Akun demo bersama tidak bisa diatur ulang
  await page.getByRole("button", { name: /^Menu akun/ }).click();
  await page.getByRole("button", { name: "Keluar" }).click();
  await page.waitForURL(pola("/"));
  await page.goto(alamat("/lupa-sandi"));
  await page.getByLabel("Email").fill("demo@nandur.com");
  await page.getByRole("button", { name: "Kirim kode" }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("Kata sandi akun bersama ini tidak bisa diubah");
}
