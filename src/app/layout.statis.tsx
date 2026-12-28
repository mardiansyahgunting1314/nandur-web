import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/bricolage-grotesque";
import "./globals.css";
import { KakiSitus } from "@/components/KakiSitus";
import { LatarKebun } from "@/components/LatarKebun";
import { aset } from "@/lib/target";
import { KepalaStatis } from "@/statis/KepalaStatis";

// Tata letak untuk build statis (GitHub Pages). Padanan layout.tsx; bedanya hanya kepala halaman,
// yang membaca sesi demo dari peramban, dan menu akun.
const situs = process.env.NANDUR_SITE_URL;

export const metadata: Metadata = {
  metadataBase: situs ? new URL(situs) : undefined,
  title: { default: "NANDUR: tanam pohon, pantau tumbuhnya", template: "%s · NANDUR" },
  description:
    "NANDUR menghubungkan penanam, Cultivator Online, dan pembeli hasil panen. Versi pratinjau dengan data contoh.",
  robots: { index: false },
  openGraph: {
    title: "NANDUR",
    description: "Tanam pohon di lahan mitra, pantau tumbuhnya, bagi hasil panennya. Versi pratinjau dengan data contoh.",
    // Gambar pratinjau butuh alamat mutlak; hanya dipasang bila alamat situs diketahui saat build.
    images: situs ? [{ url: aset("/logo/ikon-630.png"), width: 630, height: 630, alt: "NANDUR" }] : undefined,
    locale: "id_ID",
    type: "website",
  },
};

export const viewport: Viewport = { themeColor: "#d3e7de", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <LatarKebun />
        <KepalaStatis />
        <main id="isi" className="flex-1">
          {children}
        </main>
        <KakiSitus contoh />
      </body>
    </html>
  );
}
