import { test } from "@playwright/test";
import { alurMasuk } from "../bersama/alur-masuk";
import { PAKAI_MOCK } from "./bantu";

test("akun: daftar 2 langkah, verifikasi petani, lupa kata sandi 3 langkah, ganti kata sandi", async ({ page }) => {
  // Kode demo hanya tampil bila API berjalan dalam mode demo; mock kontrak selalu begitu.
  test.skip(!PAKAI_MOCK && !process.env.E2E_API_DEMO, "butuh API dalam mode demo");
  const esc = (j: string) => j.replace(/[/]/g, "\\/");
  await alurMasuk(page, (j) => j, (j) => new RegExp(`${esc(j)}(\\?.*)?$`));
});
