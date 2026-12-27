import Link from "@/components/Taut";
import { Gagal, Halaman, JudulHalaman, Kosong, Pesan } from "@/components/Keadaan";
import { TabSaring } from "@/components/TabSaring";
import { nomorHalaman, salahSatu, satu } from "@/lib/halaman";
import type { Konteks } from "@/lib/konteks";
import { label, pilihan } from "@/lib/labels";
import type { CareCategory, CareItem, Species } from "@/lib/types";

const KATEGORI = ["PUPUK", "SUPLEMEN", "HERBISIDA", "PESTISIDA", "FUNGISIDA", "PERAWATAN"] as const satisfies readonly CareCategory[];
const BAHAN_KIMIA: readonly string[] = ["HERBISIDA", "PESTISIDA", "FUNGISIDA"];

/** Satu baris "pertanyaan: jawaban" pada kartu panduan. Baris kosong tidak ditampilkan. */
function Baris({ tanya, jawab }: { tanya: string; jawab: string | null | undefined }) {
  if (!jawab) return null;
  return (
    <div className="grid gap-x-4 gap-y-0.5 py-2.5 sm:grid-cols-[8.5rem_1fr]">
      <dt className="text-sm font-semibold text-daun-900">{tanya}</dt>
      <dd className="leading-relaxed">{jawab}</dd>
    </div>
  );
}

export async function layar(k: Konteks) {
  const kategori = salahSatu(k.cari.category, KATEGORI);
  const mentah = satu(k.cari.species);
  const slug = mentah && /^[a-z0-9-]{1,60}$/.test(mentah) ? mentah : undefined;
  const [r, jenis] = await Promise.all([
    k.ambilPublik<CareItem[]>("/care-items", { category: kategori, species: slug, page: nomorHalaman(k.cari.page), pageSize: 30 }),
    k.ambilPublik<Species[]>("/species", { pageSize: 100 }),
  ]);
  const namaJenis = new Map<string, string>(jenis.ok ? jenis.data.map((s) => [s.slug, s.name]) : []);
  const adaSaring = Boolean(kategori || slug);

  return (
    <div className="wadah py-10">
      <JudulHalaman eyebrow="Panduan" judul="Panduan perawatan pohon">
        Pupuk, obat, dan perawatan yang dipakai di kebun NANDUR: untuk apa, berapa takarannya, dan kapan diberikan.
      </JudulHalaman>

      <div className="mt-6 space-y-4">
        <TabSaring dasar="/panduan" nama="category" kini={kategori} pilihan={pilihan("careCategory")} label="Saring menurut jenis perawatan" tetap={{ species: slug }} />
        {jenis.ok && jenis.data.length > 0 ? (
          <form method="get" className="flex flex-wrap items-end gap-3">
            {kategori ? <input type="hidden" name="category" value={kategori} /> : null}
            <div className="min-w-0 flex-1 basis-56 sm:max-w-xs">
              <label htmlFor="species" className="label">Untuk pohon apa?</label>
              <select id="species" name="species" defaultValue={slug ?? ""} className="isian">
                <option value="">Semua jenis pohon</option>
                {jenis.data.map((s) => (
                  <option key={s.slug} value={s.slug}>{s.name}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="tombol tombol-kedua">Tampilkan</button>
            {adaSaring ? <Link href="/panduan" className="tombol tombol-polos">Hapus saringan</Link> : null}
          </form>
        ) : null}
      </div>

      {kategori && BAHAN_KIMIA.includes(kategori) ? (
        <div className="mt-6">
          <Pesan jenis="info">
            <strong>Hati-hati dengan bahan kimia.</strong> Selalu ikuti aturan pada label kemasan, pakai sarung tangan dan masker, dan jauhkan dari anak-anak serta sumber air.
          </Pesan>
        </div>
      ) : null}

      <div className="mt-6">
        {!r.ok ? (
          <Gagal pesan={r.galat.message} ulang="/panduan" />
        ) : r.data.length === 0 ? (
          <Kosong judul="Belum ada panduan yang cocok" aksi={adaSaring ? { href: "/panduan", teks: "Lihat semua panduan" } : undefined}>
            {adaSaring ? "Coba pilih jenis perawatan atau jenis pohon yang lain." : "Panduan perawatan akan tampil di sini."}
          </Kosong>
        ) : (
          <>
            <p className="text-sm text-lumut" role="status">{r.meta?.total ?? r.data.length} panduan</p>
            <ul className="mt-3 grid gap-5 lg:grid-cols-2">
              {r.data.map((c) => (
                <li key={c.id} className="kartu p-5">
                  <p className="eyebrow">{label("careCategory", c.category)}</p>
                  <h2 className="mt-1 text-xl">{c.name}</h2>
                  <dl className="mt-3 divide-y divide-garis border-t border-garis">
                    <Baris tanya="Untuk apa" jawab={c.purpose} />
                    <Baris tanya="Manfaat" jawab={c.benefit} />
                    <Baris tanya="Takaran" jawab={c.dosage} />
                    <Baris tanya="Cara pakai" jawab={c.method} />
                    <Baris tanya="Kapan" jawab={c.timing} />
                    <Baris tanya="Perkiraan harga" jawab={c.priceNote} />
                  </dl>
                  {BAHAN_KIMIA.includes(c.category) && !kategori ? (
                    <p className="mt-3 text-sm text-lumut">Bahan kimia: ikuti label kemasan dan pakai pelindung saat menggunakannya.</p>
                  ) : null}
                  {c.speciesSlugs.length > 0 ? (
                    <p className="mt-3 border-t border-garis pt-3 text-sm">
                      <span className="text-lumut">Cocok untuk: </span>
                      {c.speciesSlugs.map((s, i) => (
                        <span key={s}>
                          {i > 0 ? ", " : ""}
                          <Link href={`/pohon/${s}`} className="tautan">{namaJenis.get(s) ?? s.replace(/-/g, " ")}</Link>
                        </span>
                      ))}
                    </p>
                  ) : null}
                </li>
              ))}
            </ul>
            <Halaman meta={r.meta} dasar="/panduan" query={{ category: kategori, species: slug }} />
          </>
        )}
      </div>
      <p className="mt-8 max-w-2xl text-sm text-lumut">
        Takaran dan harga di halaman ini adalah perkiraan umum. Keadaan tiap lahan berbeda, jadi ikuti juga saran pada laporan kebun Anda.
      </p>
    </div>
  );
}
