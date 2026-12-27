import type { Metadata } from "next";
import Link from "next/link";
import { KartuPaket } from "@/components/KartuPaket";
import { Gagal, Halaman, JudulHalaman, Kosong } from "@/components/Keadaan";
import { ambilPublik } from "@/lib/api.server";
import { nomorHalaman, salahSatu, satu, type ParamCari } from "@/lib/halaman";
import { pilihan } from "@/lib/labels";
import type { Package, Species } from "@/lib/types";

export const metadata: Metadata = { title: "Paket tanam" };

export default async function DaftarPaket({ searchParams }: { searchParams: ParamCari }) {
  const sp = await searchParams;
  const saring = {
    category: salahSatu(sp.category, ["KAYU", "MULTIGUNA"] as const),
    zone: salahSatu(sp.zone, ["RENDAH", "MENENGAH", "TINGGI"] as const),
    province: satu(sp.province),
    speciesSlug: satu(sp.speciesSlug),
  };
  const page = nomorHalaman(sp.page);
  const [paket, jenis] = await Promise.all([
    ambilPublik<Package[]>("/packages", { ...saring, page, pageSize: 12 }),
    ambilPublik<Species[]>("/species", { pageSize: 100 }),
  ]);
  const adaSaring = Object.values(saring).some(Boolean);

  return (
    <div className="wadah py-10">
      <JudulHalaman eyebrow="Tanam" judul="Paket tanam">
        Satu paket berisi jenis pohon, lahan, dan petani yang merawatnya. Pilih yang cocok, lalu atur jumlah pohonnya.
      </JudulHalaman>

      <form method="get" className="kartu mt-6 grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_auto] lg:items-end">
        <div>
          <label className="label" htmlFor="f-category">Kelompok pohon</label>
          <select id="f-category" name="category" defaultValue={saring.category ?? ""} className="isian">
            <option value="">Semua</option>
            {pilihan("category").map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="f-species">Jenis pohon</label>
          <select id="f-species" name="speciesSlug" defaultValue={saring.speciesSlug ?? ""} className="isian">
            <option value="">Semua</option>
            {jenis.ok ? jenis.data.map((s) => <option key={s.id} value={s.slug}>{s.name}</option>) : null}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="f-zone">Ketinggian lahan</label>
          <select id="f-zone" name="zone" defaultValue={saring.zone ?? ""} className="isian">
            <option value="">Semua</option>
            {pilihan("zone").map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
        <div>
          <label className="label" htmlFor="f-province">Provinsi</label>
          <input id="f-province" name="province" defaultValue={saring.province ?? ""} className="isian" placeholder="mis. Jawa Barat" autoComplete="off" />
        </div>
        <div className="flex gap-2">
          <button type="submit" className="tombol tombol-utama">Terapkan</button>
          {adaSaring ? <Link href="/paket" className="tombol tombol-polos">Hapus saringan</Link> : null}
        </div>
      </form>

      <div className="mt-8">
        {!paket.ok ? (
          <Gagal pesan={paket.galat.message} ulang="/paket" />
        ) : paket.data.length === 0 ? (
          adaSaring ? (
            <Kosong judul="Tidak ada paket yang cocok" aksi={{ href: "/paket", teks: "Hapus saringan" }}>
              Coba longgarkan saringan, misalnya kosongkan provinsi.
            </Kosong>
          ) : (
            <Kosong judul="Belum ada paket yang dibuka">
              Paket baru muncul setelah lahan dan petaninya lolos pemeriksaan. Silakan kembali lagi nanti.
            </Kosong>
          )
        ) : (
          <>
            <p className="mb-4 text-sm text-lumut" role="status">
              {paket.meta?.total ?? paket.data.length} paket dibuka
            </p>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {paket.data.map((p) => <KartuPaket key={p.id} paket={p} />)}
            </div>
            <Halaman meta={paket.meta} dasar="/paket" query={saring} />
          </>
        )}
      </div>
    </div>
  );
}
