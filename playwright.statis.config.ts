import { defineConfig, devices } from "@playwright/test";

// Tes cerita untuk demo statis (target GitHub Pages): hasil `npm run build:statis` dilayani oleh
// server berkas polos di bawah /nandur-web, tanpa API apa pun.
const PORT = Number(process.env.E2E_STATIS_PORT ?? 3320);
const AWALAN = process.env.NANDUR_BASE_PATH ?? "/nandur-web";
process.env.E2E_STATIS_ASAL = `http://localhost:${PORT}`;
process.env.E2E_STATIS_AWALAN = AWALAN;

export default defineConfig({
  testDir: "tests/statis",
  timeout: 180_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [["list"]],
  outputDir: "test-results",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    locale: "id-ID",
    actionTimeout: 20_000,
    navigationTimeout: 20_000,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "hp-390", use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: process.env.E2E_STATIS_SUDAH_DIBANGUN ? "node tests/alat/layani-statis.mjs" : "npm run build:statis && node tests/alat/layani-statis.mjs",
    url: `http://localhost:${PORT}${AWALAN}/`,
    env: { PORT: String(PORT), NANDUR_BASE_PATH: AWALAN },
    reuseExistingServer: false,
    timeout: 240_000,
  },
});
