/**
 * Aplikasi Android. Kode aplikasi ada di repo privat, jadi APK-nya dilampirkan pada rilis repo web ini
 * agar bisa diunduh siapa saja. Setelah rilis baru: terbitkan APK-nya di sini, lalu ganti nilai di bawah.
 */
const VERSI = "0.3.2";
const REPO = "https://github.com/mardiansyahgunting1314/nandur-web";

export const APLIKASI = {
  versi: VERSI,
  unduh: `${REPO}/releases/download/aplikasi-v${VERSI}/nandur-v${VERSI}.apk`,
  rilis: `${REPO}/releases/tag/aplikasi-v${VERSI}`,
  ukuran: "55 MB",
  androidMinimal: "7.0",
};
