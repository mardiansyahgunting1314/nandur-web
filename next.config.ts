import type { NextConfig } from "next";
import paket from "./package.json";

// Dua target build dari kode yang sama:
//  - bawaan: aplikasi server (cookie sesi httpOnly, penjaga peran, perantara API), keluaran standalone.
//  - NANDUR_TARGET=statis: demo statis untuk GitHub Pages. Hanya berkas *.statis.tsx yang menjadi rute,
//    sehingga route handler, proxy, dan halaman server tidak ikut; data contoh berjalan di peramban.
const statis = process.env.NANDUR_TARGET === "statis";
const awalan = process.env.NANDUR_BASE_PATH ?? "/nandur-web";

const turbopack: NextConfig["turbopack"] = {
  rules: {
    "*.css": {
      loaders: ["@tailwindcss/turbopack"],
      as: "*.css",
    },
  },
};

const server: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // `npm run dev` dibuka dari HP di Wi-Fi yang sama. Tanpa ini skrip halaman ditolak dan semua tombol mati.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*"],
  env: { NEXT_PUBLIC_NANDUR_VERSI: paket.version },
  // Backend contoh milik demo statis tidak dibawa ke build server.
  turbopack: { ...turbopack, resolveAlias: { "@/statis/kirim": "./src/statis/kirim.kosong.ts" } },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        ],
      },
    ];
  },
};

const demoStatis: NextConfig = {
  output: "export",
  basePath: awalan || undefined,
  trailingSlash: true,
  pageExtensions: ["statis.tsx"],
  images: { unoptimized: true },
  poweredByHeader: false,
  turbopack,
  env: {
    NEXT_PUBLIC_NANDUR_STATIS: "1",
    NEXT_PUBLIC_NANDUR_VERSI: paket.version,
    NEXT_PUBLIC_BASE_PATH: awalan,
  },
};

export default statis ? demoStatis : server;
