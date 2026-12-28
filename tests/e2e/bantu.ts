import { expect, type Page } from "@playwright/test";

export const API = process.env.E2E_API_URL as string;
export const PAKAI_MOCK = process.env.E2E_MOCK === "1";

// PNG 1x1 yang sah, untuk foto laporan.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);

/** Klien API langsung, hanya untuk memerankan petani (yang di dunia nyata memakai aplikasi mobile). */
export async function masukApi(email: string, password = "user123") {
  const res = await fetch(`${API}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(`login ${email} gagal: ${res.status} ${await res.text()}`);
  const { data } = (await res.json()) as { data: { user: { id: string }; accessToken: string } };
  const panggil = async <T>(jalur: string, init: { method?: string; body?: unknown; form?: FormData } = {}): Promise<T> => {
    const r = await fetch(`${API}${jalur}`, {
      method: init.method ?? (init.body || init.form ? "POST" : "GET"),
      headers: { authorization: `Bearer ${data.accessToken}`, ...(init.body ? { "content-type": "application/json" } : {}) },
      body: init.form ?? (init.body ? JSON.stringify(init.body) : undefined),
    });
    const teks = await r.text();
    if (!r.ok) throw new Error(`${jalur} gagal: ${r.status} ${teks}`);
    return (teks ? JSON.parse(teks).data : undefined) as T;
  };
  return { user: data.user, panggil };
}

export async function unggahFoto(petani: Awaited<ReturnType<typeof masukApi>>): Promise<string> {
  const form = new FormData();
  form.set("visibility", "PUBLIC");
  form.set("file", new Blob([PNG], { type: "image/png" }), "foto.png");
  return (await petani.panggil<{ id: string }>("/uploads", { form })).id;
}

export async function masukDemo(page: Page) {
  await page.goto("/masuk");
  await page.getByRole("button", { name: "Coba tanpa mendaftar" }).click();
  await page.waitForURL("**/penanam");
}

export async function gantiPeran(page: Page, peran: "Penanam" | "Cultivator Online" | "Pembeli" | "Admin" | "Tim Monitoring") {
  const beranda = { Penanam: "/penanam", "Cultivator Online": "/petani", Pembeli: "/pembeli/pesanan", Admin: "/admin", "Tim Monitoring": "/monitoring" }[peran];
  await page.getByRole("button", { name: /^Menu akun/ }).click();
  await page.getByRole("group", { name: "Ganti peran" }).getByRole("button", { name: peran, exact: true }).click();
  await page.waitForURL(`**${beranda}`);
  await expect(page.getByRole("button", { name: new RegExp(`^Menu akun: .*, ${peran}$`) })).toBeVisible();
}

/** Tegaskan tindakan pada dialog konfirmasi yang sedang terbuka. */
export async function tegaskan(page: Page, teksYa: string | RegExp) {
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: teksYa }).click();
  await expect(dialog).toBeHidden();
}

export async function statistikMock(): Promise<{ refreshCalls: number; reuseDetected: number }> {
  const asal = new URL(API).origin;
  return (await fetch(`${asal}/__mock/stats`)).json();
}
