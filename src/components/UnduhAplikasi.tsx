import { APLIKASI } from "@/lib/aplikasi";

const LANGKAH = [
  "Buka halaman ini di HP Android, lalu tekan Unduh APK.",
  "Buka berkas yang terunduh. Bila Android bertanya, izinkan pemasangan dari sumber ini.",
  "Buka NANDUR, lalu tekan Coba tanpa mendaftar.",
];

/** Bagian beranda untuk mengunduh aplikasi Android; tujuan tautan `/#aplikasi`. */
export function UnduhAplikasi() {
  return (
    <section id="aplikasi" aria-labelledby="judul-aplikasi" className="kaca-tebal scroll-mt-24 p-6 sm:p-8">
      <div className="grid gap-8 lg:grid-cols-[1fr_1.1fr]">
        <div>
          <p className="eyebrow">Aplikasi Android</p>
          <h2 id="judul-aplikasi" className="mt-1 text-2xl">
            Pasang NANDUR di HP Anda
          </h2>
          <p className="mt-3 max-w-xl">
            Pantau pohon, kerjakan tugas kebun, dan belanja di Pasar dari HP. Versi pratinjau ini memakai data contoh dan
            berjalan tanpa internet.
          </p>
          <a href={APLIKASI.unduh} className="tombol tombol-utama mt-6 min-h-[52px] px-6">
            Unduh APK ({APLIKASI.ukuran})
          </a>
          <p className="mt-3 text-sm text-lumut">
            Versi {APLIKASI.versi}, untuk Android {APLIKASI.androidMinimal} atau lebih baru.{" "}
            <a href={APLIKASI.rilis} className="tautan">
              Catatan rilis
            </a>
          </p>
        </div>
        <ol className="list-decimal space-y-3 self-center pl-5">
          {LANGKAH.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ol>
      </div>
    </section>
  );
}
