import { expect, type Page } from "@playwright/test";

// Kata "demo" tidak boleh terlihat di layar mana pun: isi halaman, judul tab, deskripsi, atau label.
// Alamat email dikecualikan, karena email akun bersama memang memuat kata itu.
export const HALAMAN_TAMU = ["/", "/masuk", "/daftar", "/lupa-sandi", "/paket", "/pohon", "/pasar", "/panduan", "/debug"];
export const HALAMAN_PERAN: Record<"Penanam" | "Cultivator Online" | "Pembeli" | "Admin" | "Tim Monitoring", string[]> = {
  Penanam: ["/penanam", "/lahan", "/lahan/baru", "/akun", "/akun/keamanan", "/akun/hak-akses", "/akun/notifikasi", "/debug", "/paket"],
  "Cultivator Online": ["/petani", "/petani/permintaan", "/petani/verifikasi", "/lahan"],
  Pembeli: ["/pasar", "/pembeli/pesanan", "/pembeli/permintaan"],
  Admin: ["/admin", "/admin/petani", "/admin/lahan", "/admin/investasi", "/admin/laporan", "/admin/monitoring", "/admin/pesanan", "/admin/buku-dana"],
  "Tim Monitoring": ["/monitoring", "/monitoring/riwayat"],
};

export async function periksaTanpaDemo(page: Page, jalur: string) {
  await expect(page.locator("main h1").first(), jalur).toBeVisible();
  const teks = await page.evaluate(() => {
    const bagian: string[] = [document.title, document.body.innerText];
    for (const m of document.querySelectorAll("meta[name=description], meta[property^='og:']")) bagian.push(m.getAttribute("content") ?? "");
    for (const el of document.querySelectorAll("[aria-label], [title], [placeholder], [alt]"))
      for (const a of ["aria-label", "title", "placeholder", "alt"]) bagian.push(el.getAttribute(a) ?? "");
    return bagian.join("\n");
  });
  const tanpaEmail = teks.replace(/\S+@\S+/g, "");
  const kena = tanpaEmail.split("\n").filter((b) => /demo/i.test(b));
  expect(kena, `kata "demo" terlihat di ${jalur}`).toEqual([]);
}
