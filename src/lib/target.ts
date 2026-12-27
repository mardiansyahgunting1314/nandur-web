// Dua target build dari satu kode:
//  - server (bawaan): Next.js dengan cookie httpOnly, penjaga peran di server, dan API sungguhan.
//  - statis (NANDUR_TARGET=statis): ekspor berkas statis untuk GitHub Pages; data contoh berjalan di peramban.
// Nilai ini ditanam saat build, sehingga kode target lain terbuang dari bundel.
export const STATIS = process.env.NEXT_PUBLIC_NANDUR_STATIS === "1";
export const AWALAN = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Alamat berkas di folder public, dengan awalan basePath bila ada. */
export function aset(jalur: string): string {
  return `${AWALAN}${jalur}`;
}
