"use client";
import { Formulir } from "./Formulir";
import Link from "@/components/Taut";
import { useEffect, useRef, useState } from "react";
import { angka, jarakTanam, rentangRupiah, rupiah } from "@/lib/format";
import { kirim, useSegarkan } from "@/lib/klien";
import { ANJURAN, PENJELASAN, label, pilihan, type LabelGroup } from "@/lib/labels";
import type { Investment, Quote } from "@/lib/types";
import { BagiHasil } from "./BagiHasil";
import { Pesan } from "./Keadaan";
import { LangkahTanam } from "./LangkahTanam";

interface RingkasPaket {
  id: string;
  title: string;
  minTrees: number;
  availableSlots: number;
  spacingOptions: string[];
  shareInvestorPct: number;
  shareFarmerPct: number;
  sharePlatformPct: number;
}

function Pilihan({
  judul,
  nama,
  kelompok,
  penjelasan,
  nilai,
  anjuran,
  onUbah,
}: {
  judul: string;
  nama: string;
  kelompok: LabelGroup;
  penjelasan: Record<string, string>;
  nilai: string;
  anjuran: string;
  onUbah: (v: string) => void;
}) {
  return (
    <fieldset>
      <legend className="label">{judul}</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {pilihan(kelompok).map((o) => (
          <label
            key={o.value}
            className="flex cursor-pointer items-start gap-2.5 rounded-md border border-lumut bg-putih p-3 has-[:checked]:border-daun-700 has-[:checked]:bg-daun-100 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-kunyit-500"
          >
            <input type="radio" name={nama} value={o.value} checked={nilai === o.value} onChange={() => onUbah(o.value)} className="mt-1 h-4 w-4 accent-daun-700" />
            <span>
              <span className="block font-semibold">
                {o.label}
                {o.value === anjuran ? <span className="ml-2 rounded-full bg-kunyit-500 px-2 py-0.5 text-xs text-daun-900">Anjuran</span> : null}
              </span>
              <span className="block text-xs text-lumut">{penjelasan[o.value]}</span>
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function AlurTanam({ paket }: { paket: RingkasPaket }) {
  const segarkan = useSegarkan();
  const jarakAnjuran = paket.spacingOptions[0] ?? "";
  const [langkah, setLangkah] = useState<1 | 2 | 3>(1);
  const [jumlah, setJumlah] = useState(String(paket.minTrees));
  const [spacing, setSpacing] = useState(jarakAnjuran);
  const [fertilizerPlan, setPupuk] = useState<string>(ANJURAN.fertilizerPlan);
  const [carePlan, setRawat] = useState<string>(ANJURAN.carePlan);
  const [harvestMethod, setPanen] = useState<string>(ANJURAN.harvestMethod);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [setuju, setSetuju] = useState(false);
  const [sibuk, setSibuk] = useState(false);
  const [galat, setGalat] = useState<string | null>(null);
  const [rincian, setRincian] = useState<Record<string, string>>({});
  const judul = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    judul.current?.focus();
  }, [langkah]);

  const n = Number(jumlah);
  const galatJumlah = !/^\d+$/.test(jumlah)
    ? "Isi dengan angka bulat, tanpa titik atau koma."
    : n < paket.minTrees
      ? `Paling sedikit ${angka(paket.minTrees)} pohon untuk paket ini.`
      : n > paket.availableSlots
        ? `Paling banyak ${angka(paket.availableSlots)} pohon, sesuai tempat yang tersisa.`
        : null;
  const pilihanKini = { packageId: paket.id, treeCount: n, spacing, fertilizerPlan, carePlan, harvestMethod };
  const diubah = spacing !== jarakAnjuran || fertilizerPlan !== ANJURAN.fertilizerPlan || carePlan !== ANJURAN.carePlan || harvestMethod !== ANJURAN.harvestMethod;

  async function hitung() {
    if (galatJumlah) return;
    setSibuk(true);
    setGalat(null);
    setRincian({});
    const r = await kirim<Quote>("investments/quote", { body: pilihanKini });
    setSibuk(false);
    if (!r.ok) {
      setGalat(r.pesan);
      setRincian(r.rincian);
      return;
    }
    setQuote(r.data);
    setSetuju(false);
    setLangkah(2);
  }

  async function pesan() {
    setSibuk(true);
    setGalat(null);
    const r = await kirim<Investment>("investments", { body: { ...pilihanKini, agree: true } });
    if (!r.ok) {
      setSibuk(false);
      setGalat(r.pesan);
      return;
    }
    segarkan(`/penanam/investasi/${r.data.id}/bayar`);
  }

  const ubahJumlah = (selisih: number) => {
    const dasar = /^\d+$/.test(jumlah) ? n : paket.minTrees;
    setJumlah(String(Math.min(paket.availableSlots, Math.max(paket.minTrees, dasar + selisih))));
  };

  return (
    <div className="mx-auto max-w-2xl">
      <LangkahTanam kini={langkah} />
      <div className="kartu mt-5 p-5 sm:p-6">
        {galat ? <div className="mb-4"><Pesan jenis="gagal">{galat}</Pesan></div> : null}

        {langkah === 1 ? (
          <Formulir
            className="space-y-6"
            onSubmit={(e) => {
              e.preventDefault();
              void hitung();
            }}
          >
            <h2 ref={judul} tabIndex={-1} className="text-xl outline-none">Berapa pohon yang ingin Anda tanam?</h2>
            <div>
              <label htmlFor="jumlah" className="label">Jumlah pohon</label>
              <div className="flex max-w-xs items-stretch gap-2">
                <button type="button" className="tombol tombol-kedua w-12 px-0 text-xl" aria-label="Kurangi satu pohon" onClick={() => ubahJumlah(-1)}>−</button>
                <input
                  id="jumlah"
                  className="isian angka text-center text-lg font-semibold"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  value={jumlah}
                  onChange={(e) => setJumlah(e.target.value.trim())}
                  aria-invalid={galatJumlah || rincian.treeCount ? true : undefined}
                  aria-describedby="p-jumlah"
                />
                <button type="button" className="tombol tombol-kedua w-12 px-0 text-xl" aria-label="Tambah satu pohon" onClick={() => ubahJumlah(1)}>+</button>
              </div>
              <p id="p-jumlah" className={`petunjuk ${galatJumlah || rincian.treeCount ? "font-semibold !text-bahaya" : ""}`}>
                {galatJumlah ?? rincian.treeCount ?? `Minimal ${angka(paket.minTrees)} pohon. Tersisa tempat untuk ${angka(paket.availableSlots)} pohon.`}
              </p>
            </div>

            <details className="rounded-md border border-garis" open={diubah || undefined}>
              <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-3 px-4 font-semibold text-daun-900">
                <span>Ubah pilihan</span>
                <span className="text-right text-xs font-normal text-lumut">
                  {jarakTanam(spacing)} · pupuk {label("fertilizer", fertilizerPlan).toLowerCase()} · perawatan {label("care", carePlan).toLowerCase()} · panen {label("harvestMethod", harvestMethod).toLowerCase()}
                </span>
              </summary>
              <div className="space-y-5 border-t border-garis p-4">
                <p className="text-sm text-lumut">Semua sudah diisi dengan nilai anjuran. Ubah hanya bila perlu; harga akan dihitung ulang oleh server.</p>
                <fieldset>
                  <legend className="label">Jarak tanam</legend>
                  <div className="flex flex-wrap gap-2">
                    {paket.spacingOptions.map((s) => (
                      <label key={s} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-lumut bg-putih px-3 has-[:checked]:border-daun-700 has-[:checked]:bg-daun-100 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-kunyit-500">
                        <input type="radio" name="spacing" value={s} checked={spacing === s} onChange={() => setSpacing(s)} className="h-4 w-4 accent-daun-700" />
                        <span className="font-semibold angka">{jarakTanam(s)}</span>
                        {s === jarakAnjuran ? <span className="rounded-full bg-kunyit-500 px-2 py-0.5 text-xs font-semibold text-daun-900">Anjuran</span> : null}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <Pilihan judul="Pupuk" nama="pupuk" kelompok="fertilizer" penjelasan={PENJELASAN.fertilizer} nilai={fertilizerPlan} anjuran={ANJURAN.fertilizerPlan} onUbah={setPupuk} />
                <Pilihan judul="Perawatan" nama="rawat" kelompok="care" penjelasan={PENJELASAN.care} nilai={carePlan} anjuran={ANJURAN.carePlan} onUbah={setRawat} />
                <Pilihan judul="Cara panen" nama="panen" kelompok="harvestMethod" penjelasan={PENJELASAN.harvestMethod} nilai={harvestMethod} anjuran={ANJURAN.harvestMethod} onUbah={setPanen} />
              </div>
            </details>

            <button type="submit" className="tombol tombol-utama min-h-12 w-full" disabled={sibuk || Boolean(galatJumlah)}>
              {sibuk ? "Menghitung biaya…" : "Hitung biaya"}
            </button>
          </Formulir>
        ) : null}

        {langkah === 2 && quote ? (
          <div className="space-y-5">
            <h2 ref={judul} tabIndex={-1} className="text-xl outline-none">Periksa biayanya</h2>
            <dl className="divide-y divide-garis border-y border-garis text-sm">
              <div className="flex justify-between gap-4 py-2.5"><dt className="text-lumut">Jumlah pohon</dt><dd className="angka font-semibold">{angka(quote.treeCount)} pohon</dd></div>
              <div className="flex justify-between gap-4 py-2.5"><dt className="text-lumut">Harga per pohon</dt><dd className="angka font-semibold">{rupiah(quote.unitPrice)}</dd></div>
              <div className="flex justify-between gap-4 py-2.5"><dt className="text-lumut">Biaya pohon dan perawatan</dt><dd className="angka font-semibold">{rupiah(quote.subtotal)}</dd></div>
              <div className="flex justify-between gap-4 py-2.5"><dt className="text-lumut">Biaya pengelolaan NANDUR</dt><dd className="angka font-semibold">{rupiah(quote.managementFee)}</dd></div>
              <div className="flex justify-between gap-4 py-3 text-base"><dt className="font-semibold">Total yang Anda bayar</dt><dd className="angka font-display text-2xl font-bold text-daun-900">{rupiah(quote.total)}</dd></div>
            </dl>
            <p className="text-sm text-lumut">
              Pilihan Anda: {jarakTanam(spacing)}, pupuk {label("fertilizer", fertilizerPlan).toLowerCase()}, perawatan {label("care", carePlan).toLowerCase()}, panen {label("harvestMethod", harvestMethod).toLowerCase()}.
            </p>
            <div className="rounded-md border border-kunyit-500 bg-kunyit-100 p-4">
              <p className="text-sm text-tinta">Proyeksi bagian Anda saat panen terjual</p>
              <p className="angka font-display text-xl font-semibold text-daun-900">{rentangRupiah(quote.projectionLow, quote.projectionHigh)}</p>
              <p className="mt-1 text-sm font-semibold text-daun-900">Proyeksi, bukan janji. Hasil tidak dijamin.</p>
              <p className="mt-1 text-sm text-tinta">{quote.disclaimer}</p>
            </div>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
              <button type="button" className="tombol tombol-kedua" onClick={() => setLangkah(1)}>Kembali, ubah pilihan</button>
              <button type="button" className="tombol tombol-utama min-h-12" onClick={() => setLangkah(3)}>Lanjut ke persetujuan</button>
            </div>
          </div>
        ) : null}

        {langkah === 3 && quote ? (
          <Formulir
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              if (setuju) void pesan();
            }}
          >
            <h2 ref={judul} tabIndex={-1} className="text-xl outline-none">Baca, lalu setujui</h2>
            <ol className="list-decimal space-y-2 pl-5 text-sm">
              <li>Anda memesan <strong className="angka">{angka(quote.treeCount)} pohon</strong> di paket {paket.title} dengan total <strong className="angka">{rupiah(quote.total)}</strong>.</li>
              <li>Uang Anda menjadi <strong>dana titipan</strong>. Dana dicairkan ke Cultivator Online bertahap (tanam, tumbuh, menjelang panen) dan hanya setelah laporan dari kebun disetujui.</li>
              <li>Saat panen terjual, hasilnya dibagi dengan porsi di bawah ini. Porsi dikunci saat Anda memesan.</li>
              <li><strong>Hasil tidak dijamin.</strong> Pohon bisa sakit atau mati, dan harga pasar bisa turun. Proyeksi {rentangRupiah(quote.projectionLow, quote.projectionHigh)} hanyalah perkiraan.</li>
              <li>Pembayaran berikutnya adalah <strong>simulasi</strong>: tidak ada uang yang berpindah.</li>
            </ol>
            <BagiHasil penanam={paket.shareInvestorPct} petani={paket.shareFarmerPct} nandur={paket.sharePlatformPct} />
            <label className="flex cursor-pointer items-start gap-3 rounded-md border border-lumut p-3 has-[:checked]:border-daun-700 has-[:checked]:bg-daun-100 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-kunyit-500">
              <input type="checkbox" checked={setuju} onChange={(e) => setSetuju(e.target.checked)} className="mt-0.5 h-5 w-5 accent-daun-700" />
              <span className="font-semibold">Saya sudah membaca dan menyetujui ketentuan di atas.</span>
            </label>
            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
              <button type="button" className="tombol tombol-kedua" onClick={() => setLangkah(2)} disabled={sibuk}>Kembali</button>
              <button type="submit" className="tombol tombol-utama min-h-12" disabled={!setuju || sibuk}>
                {sibuk ? "Memesan tempat…" : "Setuju dan pesan"}
              </button>
            </div>
            {!setuju ? <p className="text-xs text-lumut sm:text-right">Centang persetujuan untuk melanjutkan.</p> : null}
          </Formulir>
        ) : null}
      </div>
      <p className="mt-4 text-center text-sm">
        <Link href={`/paket/${paket.id}`} className="tautan">Batal, kembali ke paket</Link>
      </p>
    </div>
  );
}
