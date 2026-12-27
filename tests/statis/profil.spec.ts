import { expect, test } from "@playwright/test";
import { alurProfil } from "../bersama/alur-profil";

const AWALAN = process.env.E2E_STATIS_AWALAN as string;
const esc = (j: string) => (j === "/" ? "" : j).replace(/[/]/g, "\\/");

test("profil di peramban: menu dengan papan ketik, foto dikecilkan, alamat, notifikasi, perangkat ini", async ({ page }) => {
  const galat: string[] = [];
  page.on("console", (m) => m.type() === "error" && galat.push(m.text()));
  page.on("pageerror", (e) => galat.push(String(e)));
  const { daftar } = await alurProfil(page, (j) => `${AWALAN}${j === "/" ? "" : j}/`, (j) => new RegExp(`${AWALAN}${esc(j)}\\/(\\?.*)?$`));
  await expect(daftar.getByRole("listitem")).toHaveCount(1);
  await expect(page.getByText("Tidak ada perangkat lain yang sedang masuk.")).toBeVisible();
  expect(galat).toEqual([]);
});
