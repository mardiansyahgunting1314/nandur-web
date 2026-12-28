import { expect, test } from "@playwright/test";
import { gantiPeran, masukApi, tegaskan, unggahFoto } from "./bantu";

// Cerita demo dari ujung ke ujung. Petani di dunia nyata memakai aplikasi mobile,
// jadi langkah petani (lapor dan catat panen) diperankan lewat API; sisanya lewat layar web.
test("cerita demo: tanam, lapor, cairkan, pantau, jual, bagi hasil", async ({ page }) => {
  test.setTimeout(240_000);
  const petani = await masukApi("petani@nandur.test");
  const semuaPaket = await petani.panggil<{ id: string; title: string; status: string; minTrees: number; availableSlots: number; farmer: { id: string }; spacingOptions: string[] }[]>("/packages?pageSize=100");
  const paket = semuaPaket.find((p) => p.farmer.id === petani.user.id && p.status === "OPEN" && p.availableSlots >= p.minTrees);
  expect(paket, "harus ada paket OPEN milik petani contoh").toBeTruthy();
  if (!paket) return;

  // 1. Penanam: paket -> atur -> simulasi biaya -> setuju -> bayar (simulasi)
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Tanam pohon");
  await page.goto(`/paket/${paket.id}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(paket.title);
  await expect(page.getByText("Hasil tidak dijamin", { exact: false }).first()).toBeVisible();
  await page.getByRole("link", { name: "Tanam di paket ini" }).click();
  await page.waitForURL(/\/masuk\?next=/);
  await page.getByRole("button", { name: "Coba tanpa mendaftar" }).click();
  await page.waitForURL(`**/penanam/tanam/${paket.id}`);

  await expect(page.getByRole("status").filter({ hasText: "Langkah 1 dari 4" })).toBeVisible();
  const jumlah = page.getByLabel("Jumlah pohon");
  await expect(jumlah).toHaveValue(String(paket.minTrees));
  await jumlah.fill("0");
  await expect(page.getByRole("button", { name: "Hitung biaya" })).toBeDisabled();
  await expect(page.getByText(/Paling sedikit/)).toBeVisible();
  await jumlah.fill(String(paket.minTrees));
  await page.getByText("Ubah pilihan", { exact: true }).click();
  await expect(page.getByRole("radio", { name: /Standar/ })).toBeChecked();
  await page.getByRole("button", { name: "Hitung biaya" }).click();

  await expect(page.getByRole("heading", { name: "Periksa biayanya" })).toBeVisible();
  await expect(page.getByText("Biaya pengelolaan NANDUR")).toBeVisible();
  await expect(page.getByText("Proyeksi, bukan janji. Hasil tidak dijamin.")).toBeVisible();
  const total = (await page.locator("dt", { hasText: "Total yang Anda bayar" }).locator("xpath=following-sibling::dd").innerText()).trim();
  expect(total).toMatch(/^Rp\d{1,3}(\.\d{3})+$/);
  await page.getByRole("button", { name: "Lanjut ke persetujuan" }).click();

  const pesan = page.getByRole("button", { name: "Setuju dan pesan" });
  await expect(pesan).toBeDisabled();
  await page.getByRole("checkbox", { name: /Saya sudah membaca/ }).check();
  await pesan.click();
  await page.waitForURL(/\/penanam\/investasi\/[^/]+\/bayar$/);
  await expect(page.getByText("Pembayaran simulasi, tidak ada uang yang berpindah.", { exact: false })).toBeVisible();
  await expect(page.locator("dd", { hasText: total }).first()).toBeVisible();
  await page.getByRole("button", { name: "Bayar (simulasi)" }).click();
  await tegaskan(page, /Ya, bayar/);
  await page.waitForURL(/\/penanam\/investasi\/[^/]+\?baru=1$/);
  const idInvestasi = new URL(page.url()).pathname.split("/")[3];
  await expect(page.getByText("Pembayaran (simulasi) tercatat.")).toBeVisible();
  await expect(page.getByRole("img", { name: /Lingkar Tahun\. Tahap 2 dari 5/ })).toBeVisible();
  const kode = (await page.getByRole("navigation", { name: "Jejak" }).locator("span").last().innerText()).trim();
  expect(kode).toMatch(/^NDR-/);

  // Token tidak pernah berada di tempat yang bisa dibaca JavaScript.
  // Satu-satunya simpanan yang boleh ada: catatan kejadian untuk menu Debug (cara, alamat, status, lama jawaban).
  const bocor = await page.evaluate(() => ({
    kunci: [...Object.keys(localStorage), ...Object.keys(sessionStorage)],
    isi: JSON.stringify({ ...localStorage, ...sessionStorage }),
    cookie: document.cookie,
  }));
  expect(bocor.kunci.filter((k) => k !== "nandur:catatan")).toEqual([]);
  expect(bocor.isi).not.toMatch(/eyJ[A-Za-z0-9_-]{10,}|accessToken|refreshToken|user123/);
  expect(bocor.cookie).not.toContain("nandur_");

  // 2. Petani melapor penanaman (aplikasi mobile; di sini lewat API)
  const foto = await unggahFoto(petani);
  await petani.panggil("/reports", {
    body: { clientId: crypto.randomUUID(), investmentId: idInvestasi, activity: "PENANAMAN", occurredAt: new Date().toISOString(), notes: "Semua bibit ditanam, lubang 40 cm.", condition: "BAIK", hasFlower: false, hasFruit: false, photoIds: [foto] },
  });

  // 3. Admin meninjau laporan dan mencairkan tahap tanam
  await gantiPeran(page, "Admin");
  await expect(page.getByRole("heading", { name: "Ringkasan antrean" })).toBeVisible();
  await page.getByRole("link", { name: "Tinjau laporan" }).click();
  const laporan = page.getByRole("listitem").filter({ hasText: kode });
  await expect(laporan).toHaveCount(1);
  await expect(laporan.getByRole("img").first()).toBeVisible();
  await laporan.getByRole("button", { name: "Minta perbaikan" }).click();
  await expect(page.getByRole("dialog").getByRole("button", { name: "Kirim permintaan perbaikan" })).toBeDisabled();
  await page.getByRole("dialog").getByRole("button", { name: "Kembali" }).click();
  await laporan.getByRole("button", { name: "Setujui laporan" }).click();
  await page.getByRole("dialog").getByLabel("Saran perawatan (boleh kosong)").fill("Siram dua kali seminggu sampai musim hujan.");
  await tegaskan(page, "Ya, setujui");
  await expect(page.getByRole("listitem").filter({ hasText: kode })).toHaveCount(0);

  await page.getByRole("navigation", { name: "Utama" }).getByRole("link", { name: "Investasi" }).click();
  await page.waitForURL("**/admin/investasi");
  const baris = page.getByRole("listitem").filter({ hasText: kode });
  await expect(baris.getByText("Sedang tumbuh", { exact: true })).toBeVisible();
  await baris.getByRole("button", { name: "Cairkan dana ke Cultivator Online" }).click();
  await expect(page.getByRole("dialog").getByRole("button", { name: "Pilih tahap dulu" })).toBeDisabled();
  await page.getByRole("dialog").getByRole("radio", { name: /Tahap tanam/ }).check();
  await tegaskan(page, "Ya, cairkan tahap tanam");
  await expect(baris.getByRole("status")).toContainText("sudah dicairkan");
  // Tahap yang sama tidak bisa dicairkan dua kali: server menolak dan pesannya tampil.
  await baris.getByRole("button", { name: "Cairkan dana ke Cultivator Online" }).click();
  await page.getByRole("dialog").getByRole("radio", { name: /Tahap tanam/ }).check();
  await page.getByRole("dialog").getByRole("button", { name: "Ya, cairkan tahap tanam" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("Belum bisa dicairkan");
  await page.getByRole("dialog").getByRole("button", { name: "Kembali" }).click();

  // 4. Penanam melihat kabar, peta pohon, dan cincin
  await gantiPeran(page, "Penanam");
  await page.goto(`/penanam/investasi/${idInvestasi}`);
  await expect(page.getByRole("img", { name: /Lingkar Tahun\. Tahap 3 dari 5/ })).toBeVisible();
  await expect(page.getByText("Sedang tumbuh").first()).toBeVisible();
  await expect(page.locator(".leaflet-container")).toBeVisible();
  await expect(page.getByRole("table", { name: "Daftar pohon pada investasi ini" }).getByText("Hidup").first()).toBeVisible();
  await expect(page.getByText("Siram dua kali seminggu sampai musim hujan.")).toBeVisible();
  const bukuDana = page.getByRole("table", { name: `Buku dana investasi ${kode}` });
  await expect(bukuDana.getByText("Dana titipan masuk")).toBeVisible();
  await expect(bukuDana.getByText("Pencairan ke Cultivator Online")).toBeVisible();

  // 5. Petani mencatat panen dan menjualnya (aplikasi mobile; di sini lewat API)
  const judul = `Panen uji ${kode}`;
  const panen = await petani.panggil<{ id: string }>("/harvests", {
    body: { packageId: paket.id, productType: "KAYU", quantity: 2, unit: "m3", harvestedAt: new Date().toISOString(), notes: "Panen uji." },
  });
  await petani.panggil("/listings", { body: { harvestId: panen.id, title: judul, pricePerUnit: 1500000, shippingNote: "Diambil di kebun atau dikirim dengan truk." } });

  // 6. Pembeli memesan; penjual mengonfirmasi dan mengirim; pembeli menyelesaikan
  await gantiPeran(page, "Pembeli");
  await page.goto(`/pasar?q=${encodeURIComponent(kode)}`);
  await page.getByRole("link", { name: judul }).click();
  await page.getByLabel(/^Jumlah/).fill("999");
  await expect(page.getByText(/Paling banyak 2/)).toBeVisible();
  await page.getByLabel(/^Jumlah/).fill("2");
  await page.getByLabel("Alamat pengiriman").fill("Jl. Contoh No. 1, Desa Uji, Kecamatan Uji, Kota Contoh 40000");
  await page.getByRole("button", { name: "Pesan sekarang" }).click();
  await tegaskan(page, "Ya, buat pesanan");
  await expect(page.getByText("Pesanan dibuat")).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Rp3.000.000" })).toBeVisible();

  await gantiPeran(page, "Cultivator Online");
  const masuk = page.getByRole("listitem").filter({ hasText: judul });
  await masuk.getByRole("button", { name: "Konfirmasi pesanan" }).click();
  await masuk.getByRole("button", { name: "Tandai sudah dikirim" }).click();
  await tegaskan(page, "Ya, sudah dikirim");
  await expect(page.getByRole("listitem").filter({ hasText: judul })).toHaveCount(0);

  await gantiPeran(page, "Pembeli");
  const punyaSaya = page.getByRole("listitem").filter({ hasText: judul });
  await expect(punyaSaya.getByText("Dalam pengiriman")).toBeVisible();
  await punyaSaya.getByRole("button", { name: "Barang sudah saya terima" }).click();
  await tegaskan(page, "Ya, barang sudah diterima");
  await expect(punyaSaya.getByText("Selesai", { exact: true })).toBeVisible();

  // Bagi hasil terlihat oleh admin dan penanam
  await gantiPeran(page, "Admin");
  await page.goto("/admin/buku-dana");
  const bukuAdmin = page.getByRole("table");
  await expect(bukuAdmin.getByText("Komisi penjualan").first()).toBeVisible();
  await expect(bukuAdmin.getByText("Bagi hasil penanam").first()).toBeVisible();
  await expect(bukuAdmin.getByText("Bagi hasil Cultivator Online").first()).toBeVisible();

  await gantiPeran(page, "Penanam");
  await page.goto(`/penanam/investasi/${idInvestasi}`);
  await expect(page.getByRole("table", { name: `Buku dana investasi ${kode}` }).getByText("Bagi hasil penanam").first()).toBeVisible();
  await expect(page.getByRole("img", { name: /Lingkar Tahun\. (Semua tahap selesai|Tahap 5 dari 5)/ })).toBeVisible();
});
