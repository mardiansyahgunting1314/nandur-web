import { angka, rupiah } from "@/lib/format";
import { DISKONTO, type Kelayakan } from "@/lib/kelayakan";

const persen = (n: number) => `${angka(n * 100, 1)}%`;

/** Delapan indikator kelayakan. Istilah asing selalu didampingi arti singkatnya. */
export function IndikatorKelayakan({ data: k }: { data: Kelayakan }) {
  const baris: [string, string, string][] = [
    ["IRR", k.irr === null ? "–" : `${persen(k.irr)} per tahun`, "Perkiraan tingkat hasil tahunan"],
    ["Payback period", k.balikModal === null ? "Modal belum tertutup" : `${angka(k.balikModal, 1)} tahun`, "Lama sampai modal kembali"],
    ["NPV", rupiah(k.npv), "Keuntungan dalam nilai uang hari ini"],
    ["Profitability index", angka(k.indeks, 2), "Di atas 1 berarti hasil melebihi modal"],
    ["EBITDA", rupiah(k.ebitda), "Hasil dikurangi biaya, sebelum bunga dan pajak"],
    ["Net profit margin", persen(k.margin), "Bagian hasil yang menjadi keuntungan, sebelum pajak"],
    ["DSCR minimum", "Tidak berlaku", "Kemampuan bayar utang; investasi ini tanpa pinjaman"],
  ];
  return (
    <section aria-labelledby="j-layak" className="kartu mt-4 p-5">
      <h2 id="j-layak" className="text-xl">Indikator kelayakan investasi</h2>
      <p className="mt-1 text-sm text-lumut">Perkiraan untuk investasi yang sedang berjalan, dihitung dari nilai tengah proyeksi. Hasil tidak dijamin.</p>
      <dl className="mt-4 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
        {baris.map(([nama, nilai, arti]) => (
          <div key={nama} className="border-t border-garis py-3">
            <dt className="text-sm font-semibold text-lumut">{nama}</dt>
            <dd className="angka font-display text-lg font-semibold text-daun-900">{nilai}</dd>
            <dd className="text-xs text-lumut">{arti}</dd>
          </div>
        ))}
        <div className="border-t border-garis py-3">
          <dt className="text-sm font-semibold text-lumut">Sensitivitas NPV</dt>
          <dd className="angka text-sm font-semibold text-daun-900">Hasil rendah: {rupiah(k.npvRendah)}</dd>
          <dd className="angka text-sm font-semibold text-daun-900">Hasil tinggi: {rupiah(k.npvTinggi)}</dd>
          <dd className="text-xs text-lumut">Perubahan NPV bila hasil panen berubah</dd>
        </div>
      </dl>
      <details className="mt-2 text-sm">
        <summary className="cursor-pointer py-2 font-semibold text-daun-700">Cara menghitungnya</summary>
        <ul className="list-disc space-y-1 pl-5 text-lumut">
          <li>Modal dihitung keluar di awal, dan bagian Anda diterima sekaligus di akhir masa tanam.</li>
          <li>NPV dan profitability index memakai tingkat diskonto {angka(DISKONTO * 100)}% per tahun.</li>
          <li>Pajak dan inflasi belum dihitung.</li>
        </ul>
      </details>
    </section>
  );
}
