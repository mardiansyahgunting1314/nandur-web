/**
 * Aplikasi Android, diunduh langsung dari rilis repo nandur-mobile. Setelah rilis baru di sana, ganti VERSI
 * (dan ukuran atau versi Android minimal bila berubah).
 */
const VERSI = "0.4.0";
const REPO = "https://github.com/mardiansyahgunting1314/nandur-mobile";

export const APLIKASI = {
  versi: VERSI,
  unduh: `${REPO}/releases/download/v${VERSI}/nandur-v${VERSI}.apk`,
  rilis: `${REPO}/releases/tag/v${VERSI}`,
  ukuran: "55 MB",
  androidMinimal: "7.0",
};
