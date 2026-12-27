import { AWALAN, STATIS } from "./target";

// Pada build statis, id yang dibuat saat berjalan tidak bisa dijadikan halaman lebih dulu.
// Maka rute dinamis dipetakan ke halaman tetap dengan id di query string, sehingga tautan langsung
// dan muat ulang tetap bekerja di hosting statis.
const ID = "([^/?#]+)";
const PETA: [RegExp, (m: RegExpExecArray) => [string, string]][] = [
  [new RegExp(`^/paket/${ID}$`), (m) => ["/paket/detail", `id=${m[1]}`]],
  [new RegExp(`^/pohon/${ID}$`), (m) => ["/pohon/detail", `slug=${m[1]}`]],
  [new RegExp(`^/pasar/${ID}$`), (m) => ["/pasar/detail", `id=${m[1]}`]],
  [new RegExp(`^/penanam/tanam/${ID}$`), (m) => ["/penanam/tanam", `paketId=${m[1]}`]],
  [new RegExp(`^/penanam/investasi/${ID}/bayar$`), (m) => ["/penanam/investasi/bayar", `id=${m[1]}`]],
  [new RegExp(`^/penanam/investasi/${ID}$`), (m) => ["/penanam/investasi", `id=${m[1]}`]],
  [new RegExp(`^/penanam/pohon/${ID}$`), (m) => ["/penanam/pohon", `id=${m[1]}`]],
  [new RegExp(`^/admin/petani/${ID}$`), (m) => ["/admin/petani/detail", `id=${m[1]}`]],
];
const TETAP = new Set(["/paket/detail", "/pohon/detail", "/pasar/detail", "/admin/petani/detail", "/penanam/investasi/bayar"]);

/** `/paket/abc?x=1` -> `/paket/detail?id=abc&x=1`. Jalur lain dikembalikan apa adanya. */
export function keStatis(jalur: string): string {
  const hash = jalur.includes("#") ? jalur.slice(jalur.indexOf("#")) : "";
  const tanpaHash = hash ? jalur.slice(0, jalur.indexOf("#")) : jalur;
  const [nama, query = ""] = tanpaHash.split("?");
  const bersih = nama.length > 1 ? nama.replace(/\/+$/, "") : nama;
  if (TETAP.has(bersih)) return jalur;
  for (const [pola, buat] of PETA) {
    const m = pola.exec(bersih);
    if (m) {
      const [tujuan, q] = buat(m);
      return `${tujuan}?${q}${query ? `&${query}` : ""}${hash}`;
    }
  }
  return jalur;
}

/** Jalur untuk tautan dan router pada target yang sedang dibangun. */
export function petaJalur(jalur: string): string {
  return STATIS && jalur.startsWith("/") ? keStatis(jalur) : jalur;
}

/** Alamat lengkap untuk <a href> biasa (bukan next/link): menyertakan basePath pada target statis. */
export function alamatPenuh(jalur: string): string {
  if (!STATIS || !jalur.startsWith("/")) return jalur;
  const peta = keStatis(jalur);
  const potong = peta.search(/[?#]/);
  const nama = potong < 0 ? peta : peta.slice(0, potong);
  const sisa = potong < 0 ? "" : peta.slice(potong);
  return `${AWALAN}${nama.endsWith("/") ? nama : `${nama}/`}${sisa}`;
}

/** Jalur logis dari usePathname: tanpa garis miring penutup. */
export function rapikan(jalur: string): string {
  return jalur.length > 1 ? jalur.replace(/\/+$/, "") : jalur;
}
