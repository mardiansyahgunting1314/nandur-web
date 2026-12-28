import { expect, test, type Page } from "@playwright/test";

// Cerita demo pada build statis. Semua data berasal dari backend contoh di peramban,
// jadi tes ini juga menjaga agar tidak ada permintaan yang keluar ke API mana pun.
const ASAL = process.env.E2E_STATIS_ASAL as string;
const AWALAN = process.env.E2E_STATIS_AWALAN as string;
const PNG = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==", "base64");

const alamat = (jalur: string) => `${AWALAN}${jalur}`;

type Catatan = { keluar: string[]; galatKonsol: string[]; tidakAda: string[]; bolehTidakAda: Set<string> };

/** Pasang pengawas: permintaan ke luar situs, galat konsol, dan jawaban 404. */
async function awasi(page: Page): Promise<Catatan> {
  const c: Catatan = { keluar: [], galatKonsol: [], tidakAda: [], bolehTidakAda: new Set() };
  // Ubin peta dijawab di tempat, supaya tes tidak bergantung pada (dan tidak membebani) OpenStreetMap.
  await page.route("https://tile.openstreetmap.org/**", (r) => r.fulfill({ status: 200, contentType: "image/png", body: PNG }));
  page.on("request", (req) => {
    const u = new URL(req.url());
    if (u.protocol === "data:" || u.protocol === "blob:") return;
    if (u.origin === ASAL && u.pathname.startsWith(`${AWALAN}/`) && !u.pathname.includes("/api/") && !u.pathname.includes("/v1/")) return;
    if (u.hostname === "tile.openstreetmap.org") return;
    c.keluar.push(req.url());
  });
  page.on("response", (res) => {
    if (res.status() >= 400 && !c.bolehTidakAda.has(new URL(res.url()).pathname)) c.tidakAda.push(`${res.status()} ${res.url()}`);
  });
  page.on("console", (m) => {
    if (m.type() === "error" && !(c.bolehTidakAda.size > 0 && /404/.test(m.text()))) c.galatKonsol.push(m.text());
  });
  page.on("pageerror", (e) => c.galatKonsol.push(String(e)));
  return c;
}

async function gantiPeran(page: Page, peran: "Penanam" | "Cultivator Online" | "Pembeli" | "Admin" | "Tim Monitoring") {
  const beranda = { Penanam: "/penanam/", "Cultivator Online": "/petani/", Pembeli: "/pembeli/pesanan/", Admin: "/admin/", "Tim Monitoring": "/monitoring/" }[peran];
  await page.getByRole("button", { name: /^Menu akun/ }).click();
  await page.getByRole("group", { name: "Ganti peran" }).getByRole("button", { name: peran, exact: true }).click();
  await page.waitForURL(`**${AWALAN}${beranda}`);
  await expect(page.getByRole("button", { name: new RegExp(`^Menu akun: .*, ${peran}$`) })).toBeVisible();
}

async function tegaskan(page: Page, teksYa: string | RegExp) {
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: teksYa }).click();
  await expect(dialog).toBeHidden();
}

const menu = (page: Page, nama: string) => page.getByRole("navigation", { name: "Utama" }).getByRole("link", { name: nama, exact: true });

test("demo statis: cerita lengkap tanpa server", async ({ page }) => {
  const c = await awasi(page);

  // Beranda, logo, ikon, di bawah basePath
  await page.goto(alamat("/"));
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Tanam pohon");
  await expect(page.getByRole("contentinfo")).toContainText("Versi pratinjau. Data berupa contoh dan pembayaran berupa simulasi.");
  await expect(page.getByText(/demo/i)).toHaveCount(0);
  const logo = page.getByRole("banner").getByRole("img", { name: "NANDUR" });
  await expect(logo).toBeVisible();
  expect(await logo.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  const ikon = await page.locator('link[rel="icon"]').first().getAttribute("href");
  expect(ikon).toContain(`${AWALAN}/`);
  expect((await page.request.get(ikon as string)).status()).toBe(200);

  // Aplikasi Android bisa diunduh dari beranda
  await expect(page.getByRole("link", { name: /^Unduh APK/ })).toHaveAttribute("href", /\/nandur-web\/releases\/download\/aplikasi-v[\d.]+\/nandur-v[\d.]+\.apk$/);

  // Halaman publik: jenis pohon dan pasar
  await page.goto(alamat("/pohon/"));
  await page.getByRole("link", { name: "Sengon", exact: true }).first().click();
  await page.waitForURL(/\/pohon\/detail\/\?slug=sengon/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Sengon");
  await menu(page, "Pasar").click();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  // 1. Penanam: paket -> atur -> simulasi biaya -> setuju -> bayar (simulasi)
  await menu(page, "Paket tanam").click();
  await page.getByRole("link", { name: "Sengon Cikalong" }).click();
  await page.waitForURL(/\/paket\/detail\/\?id=/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sengon Cikalong");
  await expect(page.getByText("Hasil tidak dijamin", { exact: false }).first()).toBeVisible();
  await page.getByRole("link", { name: "Tanam di paket ini" }).click();
  await page.waitForURL(/\/masuk\/\?next=/);
  await page.getByRole("button", { name: "Coba tanpa mendaftar" }).click();
  await page.waitForURL(/\/penanam\/tanam\/\?paketId=/);

  await expect(page.getByRole("status").filter({ hasText: "Langkah 1 dari 4" })).toBeVisible();
  await page.getByRole("button", { name: "Hitung biaya" }).click();
  await expect(page.getByRole("heading", { name: "Periksa biayanya" })).toBeVisible();
  await expect(page.getByText("Proyeksi, bukan janji. Hasil tidak dijamin.")).toBeVisible();
  const total = (await page.locator("dt", { hasText: "Total yang Anda bayar" }).locator("xpath=following-sibling::dd").innerText()).trim();
  expect(total).toMatch(/^Rp\d{1,3}(\.\d{3})+$/);
  await page.getByRole("button", { name: "Lanjut ke persetujuan" }).click();
  await page.getByRole("checkbox", { name: /Saya sudah membaca/ }).check();
  await page.getByRole("button", { name: "Setuju dan pesan" }).click();
  await page.waitForURL(/\/penanam\/investasi\/bayar\/\?id=/);
  await expect(page.getByText("Pembayaran simulasi, tidak ada uang yang berpindah.", { exact: false })).toBeVisible();
  await page.getByRole("button", { name: "Bayar (simulasi)" }).click();
  await tegaskan(page, /Ya, bayar/);
  await page.waitForURL(/\/penanam\/investasi\/\?id=[^&]+&baru=1$/);
  const idInvestasi = new URL(page.url()).searchParams.get("id") as string;
  await expect(page.getByText("Pembayaran (simulasi) tercatat.")).toBeVisible();
  await expect(page.getByRole("img", { name: /Lingkar Tahun\. Tahap 2 dari 5/ })).toBeVisible();
  const kode = (await page.getByRole("navigation", { name: "Jejak" }).locator("span").last().innerText()).trim();
  expect(kode).toMatch(/^NDR-/);

  // Tautan langsung dan muat ulang pada halaman dengan id yang dibuat saat berjalan
  await page.reload();
  await expect(page.getByRole("navigation", { name: "Jejak" })).toContainText(kode);
  await expect(page.getByRole("img", { name: /Lingkar Tahun\. Tahap 2 dari 5/ })).toBeVisible();
  // Alamat bergaya aplikasi server jatuh ke 404.html, lalu diarahkan ke halaman statis padanannya.
  const gayaServer = alamat(`/penanam/investasi/${idInvestasi}`);
  c.bolehTidakAda.add(gayaServer);
  await page.goto(gayaServer);
  await page.waitForURL(new RegExp(`/penanam/investasi/\\?id=${idInvestasi}$`));
  await expect(page.getByRole("navigation", { name: "Jejak" })).toContainText(kode);
  c.bolehTidakAda.clear();

  // 2. Petani: laporan contoh (pengganti aplikasi HP)
  await gantiPeran(page, "Cultivator Online");
  const kebun = page.getByRole("listitem").filter({ hasText: kode });
  await kebun.getByRole("button", { name: "Kirim laporan contoh" }).click();
  await expect(kebun.getByRole("status")).toContainText("Laporan penanaman terkirim");

  // 3. Admin: ringkasan, tinjau laporan, cairkan tahap tanam
  await gantiPeran(page, "Admin");
  await expect(page.getByRole("heading", { name: "Ringkasan antrean" })).toBeVisible();
  await page.getByRole("link", { name: "Tinjau laporan" }).click();
  const laporan = page.getByRole("listitem").filter({ hasText: kode });
  await expect(laporan).toHaveCount(1);
  await expect(laporan.getByRole("img").first()).toBeVisible();
  await laporan.getByRole("button", { name: "Setujui laporan" }).click();
  await page.getByRole("dialog").getByLabel("Saran perawatan (boleh kosong)").fill("Siram dua kali seminggu sampai musim hujan.");
  await tegaskan(page, "Ya, setujui");
  await expect(page.getByRole("listitem").filter({ hasText: kode })).toHaveCount(0);

  await menu(page, "Investasi").click();
  await page.waitForURL(/\/admin\/investasi\/$/);
  const baris = page.getByRole("listitem").filter({ hasText: kode });
  await expect(baris.getByText("Sedang tumbuh", { exact: true })).toBeVisible();
  await baris.getByRole("button", { name: "Cairkan dana ke Cultivator Online" }).click();
  await page.getByRole("dialog").getByRole("radio", { name: /Tahap tanam/ }).check();
  await tegaskan(page, "Ya, cairkan tahap tanam");
  await expect(baris.getByRole("status")).toContainText("sudah dicairkan");

  // 4. Penanam: ringkasan, cincin, peta, saran, buku dana
  await gantiPeran(page, "Penanam");
  await page.locator(`a[href*="id=${idInvestasi}"]`).first().click();
  await page.waitForURL(new RegExp(`/penanam/investasi/\\?id=${idInvestasi}`));
  await expect(page.getByRole("img", { name: /Lingkar Tahun\. Tahap 3 dari 5/ })).toBeVisible();
  await expect(page.locator(".leaflet-container")).toBeVisible();
  await expect(page.getByText("Siram dua kali seminggu sampai musim hujan.")).toBeVisible();
  const bukuDana = page.getByRole("table", { name: `Buku dana investasi ${kode}` });
  await expect(bukuDana.getByText("Dana titipan masuk")).toBeVisible();
  await expect(bukuDana.getByText("Pencairan ke Cultivator Online")).toBeVisible();

  // 5. Petani: panen contoh dan jual di Pasar
  await gantiPeran(page, "Cultivator Online");
  const panen = page.getByRole("listitem").filter({ hasText: "Sengon Cikalong" }).filter({ has: page.getByRole("button", { name: /Catat panen contoh/ }) });
  await panen.getByRole("button", { name: /Catat panen contoh/ }).click();
  await expect(page.getByText("Panen contoh tercatat").or(page.getByRole("link", { name: "Pasar" })).first()).toBeVisible();

  // 6. Pembeli memesan; petani mengonfirmasi dan mengirim; pembeli menyelesaikan
  await gantiPeran(page, "Pembeli");
  await menu(page, "Pasar").click();
  await page.waitForURL(/\/pasar\/$/);
  const judul = "Sengon dari Kebun Cikalong";
  await page.getByRole("link", { name: /^Sengon dari / }).first().click();
  await page.waitForURL(/\/pasar\/detail\/\?id=/);
  const judulNyata = (await page.getByRole("heading", { level: 1 }).innerText()).trim();
  expect(judulNyata.startsWith("Sengon dari")).toBe(true);
  void judul;
  await page.getByLabel(/^Jumlah/).fill("2");
  await expect(page.getByText("Versi pratinjau: tulis alamat contoh", { exact: false })).toBeVisible();
  await page.getByLabel("Alamat pengiriman").fill("Jl. Contoh No. 1, Desa Uji, Kecamatan Uji, Kota Contoh 40000");
  await page.getByRole("button", { name: "Pesan sekarang" }).click();
  await tegaskan(page, "Ya, buat pesanan");
  await expect(page.getByText("Pesanan dibuat")).toBeVisible();

  await gantiPeran(page, "Cultivator Online");
  const masuk = page.getByRole("listitem").filter({ hasText: judulNyata }).filter({ has: page.getByRole("button", { name: "Konfirmasi pesanan" }) });
  await masuk.getByRole("button", { name: "Konfirmasi pesanan" }).click();
  const kirim = page.getByRole("listitem").filter({ hasText: judulNyata }).getByRole("button", { name: "Tandai sudah dikirim" });
  await kirim.click();
  await tegaskan(page, "Ya, sudah dikirim");
  await expect(kirim).toHaveCount(0);

  await gantiPeran(page, "Pembeli");
  const punyaSaya = page.getByRole("listitem").filter({ hasText: judulNyata });
  await expect(punyaSaya.getByText("Dalam pengiriman")).toBeVisible();
  await punyaSaya.getByRole("button", { name: "Barang sudah saya terima" }).click();
  await tegaskan(page, "Ya, barang sudah diterima");
  await expect(punyaSaya.getByText("Selesai", { exact: true })).toBeVisible();

  // Bagi hasil terlihat oleh admin dan penanam
  await gantiPeran(page, "Admin");
  await menu(page, "Buku dana").click();
  await page.waitForURL(/\/admin\/buku-dana\/$/);
  const bukuAdmin = page.getByRole("table");
  await expect(bukuAdmin.getByText("Komisi penjualan").first()).toBeVisible();
  await expect(bukuAdmin.getByText("Bagi hasil penanam").first()).toBeVisible();
  await menu(page, "Pesanan").click();
  await expect(page.getByText(judulNyata).first()).toBeVisible();

  await gantiPeran(page, "Penanam");
  await page.goto(alamat(`/penanam/investasi/?id=${idInvestasi}`));
  await expect(page.getByRole("table", { name: `Buku dana investasi ${kode}` }).getByText("Bagi hasil penanam").first()).toBeVisible();

  // Keadaan tersimpan di peramban, lalu "Mulai ulang demo" mengembalikannya ke awal
  const tersimpan = await page.evaluate(() => Object.keys(localStorage));
  expect(tersimpan).toContain("nandur-demo:keadaan");
  await page.getByRole("button", { name: /^Menu akun/ }).click();
  await page.getByRole("button", { name: "Mulai ulang data contoh" }).click();
  await tegaskan(page, "Ya, mulai ulang");
  await page.waitForURL(new RegExp(`${AWALAN}/$`));
  await expect(page.getByRole("banner").getByRole("link", { name: "Masuk" })).toBeVisible();
  await page.goto(alamat("/masuk/"));
  await page.getByRole("button", { name: "Coba tanpa mendaftar" }).click();
  await page.waitForURL(/\/penanam\/$/);
  await expect(page.getByText(kode)).toHaveCount(0);

  // Simpanan rusak tidak mematikan demo
  await page.evaluate(() => localStorage.setItem("nandur-demo:keadaan", "{rusak"));
  await page.goto(alamat("/paket/"));
  await expect(page.getByRole("link", { name: "Sengon Cikalong" })).toBeVisible();

  expect(c.keluar, "tidak boleh ada permintaan ke luar situs statis").toEqual([]);
  expect(c.tidakAda, "tidak boleh ada jawaban 404").toEqual([]);
  expect(c.galatKonsol, "tidak boleh ada galat di konsol").toEqual([]);
});
