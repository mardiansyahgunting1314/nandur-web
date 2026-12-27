import type { ReactNode } from "react";
import Taut from "@/components/Taut";
import { Logo } from "./Logo";

/**
 * Bingkai layar masuk, daftar, dan lupa kata sandi: satu panel kaca tebal di atas latar "Kebun pagi" penuh.
 * Semua teks berada di dalam panel, supaya tidak ada teks kecil langsung di atas gambar latar.
 */
export function BingkaiMasuk({ judul, ajakan, langkah, children, kaki, contoh = false }: { contoh?: boolean; judul: string; ajakan?: ReactNode; langkah?: string; children: ReactNode; kaki?: ReactNode }) {
  return (
    <div data-latar="penuh" data-tanpa-bilah className="wadah flex min-h-svh items-center justify-center py-4 lg:justify-end lg:pr-[8%]">
      <div className="kaca-tebal buram panel-naik w-full max-w-[26rem] p-6 sm:px-8 sm:py-6">
        <Taut href="/" aria-label="NANDUR, ke beranda" className="inline-flex min-h-11 items-center rounded-md">
          <Logo tinggi={30} className="logo-tumbuh" />
        </Taut>
        {langkah ? (
          <p role="status" className="mt-3 text-xs font-semibold text-lumut">
            {langkah}
          </p>
        ) : null}
        <h1 className={`${langkah ? "mt-1" : "mt-2"} text-xl sm:text-2xl`}>{judul}</h1>
        {ajakan ? <p className="mt-1 text-sm text-lumut">{ajakan}</p> : null}
        <div className="mt-4">{children}</div>
        {kaki ? <div className="mt-4 border-t border-garis pt-3 text-center text-sm">{kaki}</div> : null}
        <p className="mt-3 text-center text-xs text-lumut">
          {contoh ? "Versi pratinjau. Data berupa contoh dan pembayaran berupa simulasi." : "Versi pratinjau. Pembayaran berupa simulasi."}
        </p>
      </div>
    </div>
  );
}
