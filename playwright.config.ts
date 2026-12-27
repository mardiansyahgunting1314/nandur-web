import { defineConfig, devices } from "@playwright/test";

// Bawaan: web dibangun lalu dijalankan di port 3310 melawan mock kontrak di port 4310.
// Melawan API sungguhan: E2E_API_URL=http://127.0.0.1:4100/v1 npm run test:e2e
// (API harus sudah berjalan dengan mode demo dan folder data sementara).
// Berkas ini juga dimuat ulang di proses pekerja, jadi keputusan disimpan di E2E_MOCK.
const pakaiMock = process.env.E2E_MOCK !== undefined ? process.env.E2E_MOCK === "1" : !process.env.E2E_API_URL;
const API = process.env.E2E_API_URL ?? "http://127.0.0.1:4310/v1";
const PORT = Number(process.env.E2E_WEB_PORT ?? (pakaiMock ? 3310 : 3311));
process.env.E2E_API_URL = API;
process.env.E2E_MOCK = pakaiMock ? "1" : "";

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 120_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1, // mesin ini dipakai bersama; alur cerita juga berurutan
  retries: 0,
  reporter: [["list"]],
  outputDir: "test-results",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    locale: "id-ID",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    ...(pakaiMock
      ? [{ command: "node tests/mock/server.mjs", url: "http://127.0.0.1:4310/v1/stats/public", env: { PORT: "4310" }, reuseExistingServer: false, timeout: 30_000 }]
      : []),
    {
      command: "npm run build && npm start",
      url: `http://localhost:${PORT}/masuk`,
      env: { NANDUR_API_URL: API, NANDUR_DEMO_ACCOUNTS: "true", PORT: String(PORT) },
      reuseExistingServer: false,
      timeout: 240_000,
    },
  ],
});
