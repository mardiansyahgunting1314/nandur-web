/* eslint-disable @next/next/no-img-element */
// Logo NANDUR. Satu-satunya tempat berkas logo dirujuk, supaya mudah diganti.
// Berkas sumber: public/logo (salinan dari nandur-api/docs/logo). Jangan digambar ulang atau diwarnai ulang.
import { aset } from "@/lib/target";

const BERKAS = {
  terang: { src: "/logo/logo.svg", rasio: 331 / 100 },
  gelap: { src: "/logo/logo-terbalik.svg", rasio: 331 / 100 },
  tanda: { src: "/logo/mark.svg", rasio: 1 },
  tandaGelap: { src: "/logo/mark-terbalik.svg", rasio: 1 },
} as const;

export function Logo({
  ragam = "terang",
  tinggi = 32,
  className,
}: {
  ragam?: keyof typeof BERKAS;
  tinggi?: number;
  className?: string;
}) {
  const b = BERKAS[ragam];
  return (
    <img
      src={aset(b.src)}
      alt="NANDUR"
      height={tinggi}
      width={Math.round(tinggi * b.rasio)}
      className={className}
      style={{ height: tinggi, width: "auto" }}
    />
  );
}
