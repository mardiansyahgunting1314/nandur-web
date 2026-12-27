import { Lencana } from "@/components/Lencana";
import { TombolAksi } from "@/components/TombolAksi";
import { angka } from "@/lib/format";
import type { Investment } from "@/lib/types";

/**
 * Hanya pada demo statis. Laporan dan catatan panen petani sebenarnya dikirim dari aplikasi HP,
 * yang tidak tersambung ke demo di peramban. Tombol di sini membuat contohnya supaya alur
 * (laporan, tinjauan admin, pencairan, panen, pesanan) bisa dicoba sampai selesai.
 */
export function ContohPetani({ investasi }: { investasi: Investment[] }) {
  const aktif = investasi.filter((i) => i.status === "FUNDED" || i.status === "PLANTING" || i.status === "GROWING");
  const paketPanen = new Map<string, string>();
  for (const i of investasi) if (i.status === "GROWING") paketPanen.set(i.package.id, i.package.title);
  return (
    <section aria-labelledby="j-contoh" className="mt-8 rounded-xl border border-kunyit-500 bg-kunyit-100 p-5">
      <h2 id="j-contoh" className="text-lg">Demo: kirim contoh dari sini</h2>
      <p className="mt-1 max-w-2xl text-sm text-tinta">
        Aplikasi HP tidak tersambung ke demo di peramban ini. Sebagai gantinya, tombol di bawah membuat laporan kegiatan
        atau catatan panen contoh, seolah dikirim dari kebun. Setelah itu ganti peran ke Admin untuk meninjaunya.
      </p>
      {aktif.length === 0 ? (
        <p className="mt-4 text-sm text-lumut">
          Belum ada kebun yang sedang dikerjakan. Ganti peran ke Penanam, tanam satu paket sampai pembayaran simulasi selesai, lalu kembali ke sini.
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-garis rounded-md border border-garis bg-putih">
          {aktif.map((i) => (
            <li key={i.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3">
              <div className="min-w-0 flex-1 basis-56">
                <p className="font-semibold">{i.package.title}</p>
                <p className="text-sm text-lumut">
                  <span className="angka">{i.code}</span> · {angka(i.treeCount)} pohon · <Lencana kelompok="investmentStatus" kode={i.status} />
                </p>
              </div>
              {i.status === "PLANTING" ? (
                <p role="status" className="max-w-xs text-sm font-semibold text-daun-700">
                  Laporan penanaman terkirim. Menunggu tinjauan admin dan pencairan tahap tanam.
                </p>
              ) : (
                <TombolAksi
                  jalur="demo/sample-report"
                  body={{ investmentId: i.id }}
                  teks="Kirim laporan contoh"
                  ragam="kedua"
                  berhasil="Laporan contoh terkirim. Admin bisa meninjaunya."
                />
              )}
            </li>
          ))}
        </ul>
      )}
      {paketPanen.size > 0 ? (
        <div className="mt-4">
          <h3 className="text-base">Panen</h3>
          <ul className="mt-2 divide-y divide-garis rounded-md border border-garis bg-putih">
            {[...paketPanen].map(([id, judul]) => (
              <li key={id} className="flex flex-wrap items-center gap-x-4 gap-y-2 p-3">
                <p className="min-w-0 flex-1 basis-56 font-semibold">{judul}</p>
                <TombolAksi
                  jalur="demo/sample-harvest"
                  body={{ packageId: id }}
                  teks="Catat panen contoh dan jual di Pasar"
                  ragam="kedua"
                  berhasil="Panen contoh tercatat dan tampil di Pasar."
                />
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </section>
  );
}
