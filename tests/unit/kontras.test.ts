import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { WARNA_LATAR } from "@/components/LatarKebun";

// Pemeriksaan kontras desain kaca (docs/DESAIN.md: "Kontras >= 4.5:1 dihitung terhadap bagian latar
// yang paling buruk di belakang kaca"). Angka kaca dibaca dari globals.css dan warna latar dari
// LatarKebun.tsx, jadi tes ini gagal bila salah satunya diubah sampai teks tidak lagi terbaca.
const css = readFileSync(new URL("../../src/app/globals.css", import.meta.url), "utf8");

type Rgb = [number, number, number];
const hex = (h: string): Rgb => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as Rgb;
const token = (nama: string): Rgb => {
  const m = new RegExp(`--color-${nama}:\\s*(#[0-9a-fA-F]{6})`).exec(css);
  if (!m) throw new Error(`token ${nama} tidak ada`);
  return hex(m[1]);
};
const angka = (nama: string): number => {
  const m = new RegExp(`:root\\s*{[^}]*--${nama}:\\s*([0-9.]+)`).exec(css);
  if (!m) throw new Error(`variabel ${nama} tidak ada`);
  return Number(m[1]);
};
const warnaVar = (nama: string): Rgb => {
  const m = new RegExp(`--${nama}:\\s*(#[0-9a-fA-F]{6})`).exec(css);
  if (!m) throw new Error(`variabel ${nama} tidak ada`);
  return hex(m[1]);
};
/** `atas` dengan kepekatan `a` di atas `bawah`. */
const tumpuk = (atas: Rgb, a: number, bawah: Rgb): Rgb => atas.map((v, i) => v * a + bawah[i] * (1 - a)) as Rgb;
const terang = (c: Rgb) => {
  const [r, g, b] = c.map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const kontras = (a: Rgb, b: Rgb) => {
  const [x, y] = [terang(a), terang(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

const PUTIH: Rgb = [255, 255, 255];
const KABUT: Rgb = [243, 246, 242]; // warna selubung di .latar-selubung
// Semua warna yang bisa berada di belakang kaca: langit, matahari, bukit, tajuk, batang.
const LATAR: Rgb[] = [...WARNA_LATAR.langit, WARNA_LATAR.matahari, ...WARNA_LATAR.bukit, ...WARNA_LATAR.tajuk, WARNA_LATAR.batang].map(hex);
const latarTenang = LATAR.map((c) => tumpuk(KABUT, angka("selubung"), c));

const tinta = token("tinta");
const lumut = token("lumut");
const daun900 = token("daun-900");
const daun700 = token("daun-700");
const daun100 = token("daun-100");
const bahaya = token("bahaya");

function terburuk(teks: Rgb, permukaan: Rgb[]): number {
  return Math.min(...permukaan.map((p) => kontras(teks, p)));
}

describe("kontras desain kaca >= 4.5:1 pada latar paling buruk", () => {
  it("selubung di CSS memakai warna kabut yang dihitung di sini", () => {
    expect(css).toMatch(/\.latar-selubung\s*{[^}]*rgb\(243 246 242 \/ var\(--selubung\)\)/);
  });

  const kartuTenang = latarTenang.map((c) => tumpuk(PUTIH, angka("kaca-isi"), c));
  const tebalTenang = latarTenang.map((c) => tumpuk(PUTIH, angka("kaca-tebal-isi"), c));
  // Versi penuh: tanpa selubung; kartu dinaikkan ke kepekatan kaca tebal (lihat globals.css).
  const tebalPenuh = LATAR.map((c) => tumpuk(PUTIH, angka("kaca-tebal-isi"), c));
  const gelap = [...LATAR, ...latarTenang].map((c) => tumpuk(daun900, angka("kaca-gelap-isi"), c));

  it.each([
    ["tinta", tinta],
    ["lumut (teks sekunder)", lumut],
    ["daun-900 (judul)", daun900],
    ["daun-700 (tautan)", daun700],
    ["bahaya", bahaya],
  ])("%s di atas kartu kaca, layar kerja", (_n, warna) => {
    expect(terburuk(warna, kartuTenang)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([
    ["tinta", tinta],
    ["lumut", lumut],
    ["daun-700", daun700],
    ["bahaya", bahaya],
  ])("%s di atas kaca tebal, layar kerja dan layar penuh", (_n, warna) => {
    expect(terburuk(warna, tebalTenang)).toBeGreaterThanOrEqual(4.5);
    expect(terburuk(warna, tebalPenuh)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([
    ["putih", PUTIH],
    ["daun-100", daun100],
  ])("%s di atas kaca gelap", (_n, warna) => {
    expect(terburuk(warna, gelap)).toBeGreaterThanOrEqual(4.5);
  });

  it.each([
    ["teks lepas (pengganti lumut di luar kartu)", warnaVar("teks-lepas")],
    ["tinta lepas", tinta],
    ["judul dan tautan lepas (daun-900)", daun900],
  ])("%s langsung di atas latar tenang", (_n, warna) => {
    expect(terburuk(warna, latarTenang)).toBeGreaterThanOrEqual(4.5);
  });

  it("tombol utama: putih di atas daun-700; aksen: daun-900 di atas kunyit", () => {
    expect(kontras(PUTIH, daun700)).toBeGreaterThanOrEqual(4.5);
    expect(kontras(daun900, token("kunyit-500"))).toBeGreaterThanOrEqual(4.5);
  });

  it("cadangan padat tersedia untuk kurangi transparansi, kontras tinggi, dan tanpa backdrop-filter", () => {
    expect(css).toMatch(/@media \(prefers-reduced-transparency: reduce\), \(prefers-contrast: more\)\s*{\s*:root\s*{[^}]*--kaca-isi:\s*1;[^}]*--kaca-tebal-isi:\s*1;[^}]*--kaca-gelap-isi:\s*1;/);
    expect(css).toMatch(/@supports not \(\(backdrop-filter: blur\(1px\)\)/);
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/);
  });
});
