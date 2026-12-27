import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Setelah masuk, keluar, atau ganti peran, cookie sesi berubah. Muat ulang penuh disengaja
      // supaya tidak ada data peran sebelumnya yang tertinggal di cache router.
      "@next/next/no-location-assign-relative-destination": "off",
    },
  },
  {
    files: ["tests/mock/**", "src/tiruan/**"],
    rules: { "@typescript-eslint/no-unused-vars": "off" },
  },
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "test-results/**", "playwright-report/**"]),
]);

export default eslintConfig;
