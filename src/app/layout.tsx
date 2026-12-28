import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/bricolage-grotesque";
import "./globals.css";
import { KakiSitus } from "@/components/KakiSitus";
import { demoAktif } from "@/lib/sesi/konfig";
import { LatarKebun } from "@/components/LatarKebun";
import { KepalaSitus } from "@/components/KepalaSitus";

const situs = process.env.NANDUR_SITE_URL;

export const metadata: Metadata = {
  metadataBase: situs ? new URL(situs) : undefined,
  title: { default: "NANDUR: tanam pohon, pantau tumbuhnya", template: "%s · NANDUR" },
  description:
    "NANDUR menghubungkan penanam, Cultivator Online, dan pembeli hasil panen. Pilih paket tanam, pantau tiap pohon, dan bagi hasil panennya.",
  openGraph: {
    title: "NANDUR",
    description: "Tanam pohon di lahan mitra, pantau tumbuhnya, bagi hasil panennya.",
    images: [{ url: "/logo/ikon-630.png", width: 630, height: 630, alt: "NANDUR" }],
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
        <KepalaSitus />
        <main id="isi" className="flex-1">
          {children}
        </main>
        <KakiSitus contoh={demoAktif()} />
      </body>
    </html>
  );
}
