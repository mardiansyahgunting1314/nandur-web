import type { Metadata } from "next";
import Link from "next/link";
import { Gagal, JudulHalaman, Kosong } from "@/components/Keadaan";
import { Lencana } from "@/components/Lencana";
import { ambilPublik } from "@/lib/api.server";
import { rentang } from "@/lib/format";
import { salahSatu, satu, type ParamCari } from "@/lib/halaman";
import { label, pilihan } from "@/lib/labels";
import type { Species } from "@/lib/types";

export const metadata: Metadata = { title: "Jenis pohon" };

export default async function KatalogPohon({ searchParams }: { searchParams: ParamCari }) {
  const sp = await searchParams;
  const saring = {
    category: salahSatu(sp.category, ["KAYU", "MULTIGUNA"] as const),
    zone: salahSatu(sp.zone, ["RENDAH", "MENENGAH", "TINGGI"] as const),
    q: satu(sp.q),
  };
  const r = await ambilPublik<Species[]>("/species", { ...saring, pageSize: 100 });
  const adaSaring = Object.values(saring).some(Boolean);
  return (
    <div className="wadah py-10">
      <JudulHalaman eyebrow="Katalog" judul="Jenis pohon">
        Kenali dulu pohonnya: di ketinggian berapa ia tumbuh, berapa lama sampai panen, dan apa risikonya.
      </JudulHalaman>
      <form method="get" className="kartu mt-6 grid gap-4 p-4 sm:grid-cols-[1.4fr_1fr_1fr_auto] sm:items-end">
        <div>
          <label className="label" htmlFor="q">Cari nama pohon</label>
          <input id="q" name="q" type="search" defaultValue={saring.q ?? ""} className="isian" placeholder="mis. durian" />
        </div>
        <div>
          <label className="label" htmlFor="category">Kelompok</label>
          <select id="category" name="category" defaultValue={saring.category ?? ""} className="isian">
            <option value="">Semua</option>
            {pilihan("category").map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="zone">Ketinggian</label>
          <select id="zone" name="zone" defaultValue={saring.zone ?? ""} className="isian">
            <option value="">Semua</option>
            {pilihan("zone").map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <button type="submit" className="tombol tombol-utama">Cari</button>
      </form>
      <div className="mt-8">
        {!r.ok ? (
          <Gagal pesan={r.galat.message} ulang="/pohon" />
        ) : r.data.length === 0 ? (
          <Kosong judul={adaSaring ? "Tidak ada jenis pohon yang cocok" : "Katalog belum terisi"} aksi={adaSaring ? { href: "/pohon", teks: "Hapus saringan" } : undefined}>
            {adaSaring ? "Coba kata lain atau kosongkan saringan." : "Jenis pohon akan muncul di sini setelah ditambahkan."}
          </Kosong>
        ) : (
          <div className="kartu overflow-x-auto">
            <table className="tabel min-w-[640px]">
              <caption className="sr-only">Daftar jenis pohon</caption>
              <thead>
                <tr><th scope="col">Pohon</th><th scope="col">Kelompok</th><th scope="col">Ketinggian</th><th scope="col">Sampai panen</th><th scope="col">Hasil</th></tr>
              </thead>
              <tbody>
                {r.data.map((s) => (
                  <tr key={s.id}>
                    <th scope="row" className="p-3 text-left align-top font-normal">
                      <Link href={`/pohon/${s.slug}`} className="tautan">{s.name}</Link>
                      <span className="block text-xs italic text-lumut">{s.latinName}</span>
                    </th>
                    <td><Lencana teks={label("category", s.category)} /></td>
                    <td className="angka whitespace-nowrap">{rentang(s.elevationMin, s.elevationMax, "mdpl")}</td>
                    <td className="whitespace-nowrap">{rentang(s.harvestYearsMin, s.harvestYearsMax, "tahun")}</td>
                    <td>{s.productTypes.map((t) => label("productType", t)).join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
