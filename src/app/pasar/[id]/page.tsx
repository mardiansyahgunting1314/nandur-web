/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FormPesan } from "@/components/FormPesan";
import { IlustrasiMedan } from "@/components/IlustrasiMedan";
import { Gagal } from "@/components/Keadaan";
import { Lencana } from "@/components/Lencana";
import { ambilPublik, pengguna } from "@/lib/api.server";
import { angka, rupiah, tanggal } from "@/lib/format";
import { label } from "@/lib/labels";
import { alamatBerkas } from "@/lib/media";
import type { Listing } from "@/lib/types";

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await ambilPublik<Listing>(`/listings/${encodeURIComponent((await params).id)}`);
  return { title: r.ok ? r.data.title : "Hasil panen" };
}

export default async function DetailHasil({ params }: Props) {
  const { id } = await params;
  const [r, user] = await Promise.all([ambilPublik<Listing>(`/listings/${encodeURIComponent(id)}`), pengguna()]);
  if (!r.ok) {
    if (r.galat.status === 404) notFound();
    return <div className="wadah py-10"><Gagal pesan={r.galat.message} ulang={`/pasar/${id}`} /></div>;
  }
  const l = r.data;
  const foto = alamatBerkas(l.photoUrl);
  const bisaBeli = l.status === "OPEN" && l.availableQuantity > 0;
  return (
    <div className="wadah py-8">
      <nav aria-label="Jejak" className="text-sm">
        <Link href="/pasar" className="tautan">Pasar</Link>
        <span aria-hidden className="mx-2 text-lumut">/</span>
        <span className="text-lumut">{l.title}</span>
      </nav>
      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_24rem]">
        <div className="min-w-0">
          <div className="kartu overflow-hidden">
            {foto ? (
              <img src={foto} alt={`Foto ${l.title}`} className="h-64 w-full object-cover" />
            ) : (
              <IlustrasiMedan benih={l.id} nada={l.productType === "KAYU" ? "jati" : "daun"} className="h-64 w-full" />
            )}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Lencana kelompok="listingStatus" kode={l.status} />
            <Lencana teks={label("productType", l.productType)} />
          </div>
          <h1 className="mt-3 text-2xl md:text-3xl">{l.title}</h1>
          <p className="mt-1 text-lumut">{l.speciesName} · dari {l.regency}, {l.province}</p>
          <dl className="mt-6 grid gap-x-8 gap-y-3 border-y border-garis py-4 text-sm sm:grid-cols-2">
            <div><dt className="text-lumut">Harga</dt><dd className="angka font-semibold">{rupiah(l.pricePerUnit)} per {l.unit}</dd></div>
            <div><dt className="text-lumut">Tersedia</dt><dd className="angka font-semibold">{angka(l.availableQuantity, 2)} dari {angka(l.quantity, 2)} {l.unit}</dd></div>
            <div><dt className="text-lumut">Ditawarkan sejak</dt><dd className="font-semibold">{tanggal(l.createdAt)}</dd></div>
            <div className="sm:col-span-2"><dt className="text-lumut">Catatan pengiriman</dt><dd>{l.shippingNote || "Belum ada catatan pengiriman."}</dd></div>
          </dl>
        </div>
        <aside aria-label="Pesan hasil panen" className="kartu self-start p-5 lg:sticky lg:top-6">
          <p className="angka font-display text-3xl font-bold text-daun-900">{rupiah(l.pricePerUnit)}<span className="font-sans text-base font-normal text-lumut"> / {l.unit}</span></p>
          <div className="mt-4">
            {!bisaBeli ? (
              <p className="rounded-md border border-garis bg-kabut p-3 text-sm">Hasil panen ini sudah tidak tersedia. <Link className="tautan" href="/pasar">Lihat yang lain</Link>.</p>
            ) : !user ? (
              <>
                <Link href={`/masuk?next=${encodeURIComponent(`/pasar/${l.id}`)}`} className="tombol tombol-utama min-h-12 w-full">Masuk untuk memesan</Link>
                <p className="petunjuk text-center">Pemesanan memakai akun pembeli.</p>
              </>
            ) : user.role !== "BUYER" ? (
              <p className="rounded-md border border-garis bg-kabut p-3 text-sm">Anda masuk sebagai {label("role", user.role).toLowerCase()}. Hanya akun pembeli yang bisa memesan hasil panen.</p>
            ) : (
              <FormPesan idHasil={l.id} satuan={l.unit} tersedia={l.availableQuantity} hargaSatuan={rupiah(l.pricePerUnit)} />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
