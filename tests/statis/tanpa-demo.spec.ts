import { test } from "@playwright/test";
import { HALAMAN_PERAN, HALAMAN_TAMU, periksaTanpaDemo } from "../bersama/tanpa-demo";
import { alamat, gantiPeran, masukDemo } from "./bantu";

test("kata demo tidak terlihat di halaman mana pun", async ({ page }) => {
  const ke = (j: string) => alamat(j === "/" ? "/" : `${j}/`);
  for (const j of HALAMAN_TAMU) {
    await page.goto(ke(j));
    await periksaTanpaDemo(page, j);
  }
  await masukDemo(page);
  for (const peran of ["Penanam", "Cultivator Online", "Pembeli", "Admin", "Tim Monitoring"] as const) {
    if (peran !== "Penanam") await gantiPeran(page, peran);
    for (const j of HALAMAN_PERAN[peran]) {
      await page.goto(ke(j));
      await periksaTanpaDemo(page, j);
    }
    if (peran === "Penanam") {
      await page.goto(ke("/penanam"));
      await page.getByRole("button", { name: /^Menu akun/ }).click();
      await periksaTanpaDemo(page, "menu akun");
      await page.keyboard.press("Escape");
    }
  }
});
