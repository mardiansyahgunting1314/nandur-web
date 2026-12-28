import Link from "@/components/Taut";
import { Logo } from "./Logo";

/** `contoh`: data yang tampil adalah data contoh (mode coba atau target statis). */
export function KakiSitus({ contoh = false }: { contoh?: boolean }) {
  return (
    <footer className="mt-16 border-t border-putih/70 bg-putih/90">
      <div className="wadah grid gap-8 py-10 md:grid-cols-[1.2fr_1fr_1.6fr]">
        <div>
          <Logo tinggi={28} />
          <p className="mt-3 max-w-xs text-sm text-lumut">
            Nandur berarti menanam. Tempat penanam, Cultivator Online, dan pembeli hasil panen bertemu.
          </p>
        </div>
        <nav aria-label="Kaki halaman">
          <ul className="space-y-1 text-sm">
            <li><Link className="tautan" href="/paket">Paket tanam</Link></li>
            <li><Link className="tautan" href="/pohon">Jenis pohon</Link></li>
            <li><Link className="tautan" href="/pasar">Pasar hasil panen</Link></li>
            <li><Link className="tautan" href="/daftar">Daftar</Link></li>
            <li><Link className="tautan" href="/#aplikasi">Unduh aplikasi Android</Link></li>
          </ul>
        </nav>
        <div className="text-sm text-lumut">
          <p className="font-semibold text-tinta">Yang perlu Anda tahu</p>
          <p className="mt-1">
            Pembayaran di NANDUR saat ini masih simulasi: tidak ada uang yang berpindah. Proyeksi hasil
            selalu berupa rentang dan tidak dijamin, karena pohon bergantung pada cuaca, hama, dan harga pasar.
          </p>
        </div>
      </div>
      <div className="border-t border-garis">
        <p className="wadah flex flex-wrap items-center gap-x-4 gap-y-1 py-4 text-xs text-lumut">
          <span>{contoh ? "Versi pratinjau. Data berupa contoh dan pembayaran berupa simulasi." : "Versi pratinjau. Pembayaran berupa simulasi."}</span>
          {contoh ? <Link className="tautan" href="/debug">Diagnostik</Link> : null}
        </p>
      </div>
    </footer>
  );
}
