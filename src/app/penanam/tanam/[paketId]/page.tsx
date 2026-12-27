import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AlurTanam } from "@/components/AlurTanam";
import { Gagal, Kosong } from "@/components/Keadaan";
import { ambil, wajibPeran } from "@/lib/api.server";
import type { Package } from "@/lib/types";

export const metadata: Metadata = { title: "Tanam" };

export default async function Tanam({ params }: { params: Promise<{ paketId: string }> }) {
  await wajibPeran("INVESTOR");
  const { paketId } = await params;
  const r = await ambil<Package>(`/packages/${encodeURIComponent(paketId)}`);
  if (!r.ok) {
    if (r.galat.status === 404) notFound();
    return <div className="wadah py-10"><Gagal pesan={r.galat.message} ulang={`/penanam/tanam/${paketId}`} /></div>;
  }
  const p = r.data;
  return (
    <div className="wadah py-8">
      <p className="eyebrow">Tanam</p>
      <h1 className="mt-1 text-2xl">{p.title}</h1>
      <p className="mt-1 text-lumut">{p.species.name} · {p.land.regency}, {p.land.province}</p>
      <div className="mt-6">
        {p.status !== "OPEN" || p.availableSlots < p.minTrees ? (
          <Kosong judul="Paket ini sedang tidak menerima penanam baru" aksi={{ href: "/paket", teks: "Lihat paket lain" }}>
            Tempatnya sudah penuh atau paketnya ditutup.
          </Kosong>
        ) : p.spacingOptions.length === 0 ? (
          <Gagal pesan="Paket ini belum punya pilihan jarak tanam. Hubungi tim NANDUR atau pilih paket lain." />
        ) : (
          <AlurTanam
            paket={{
              id: p.id,
              title: p.title,
              minTrees: p.minTrees,
              availableSlots: p.availableSlots,
              spacingOptions: p.spacingOptions,
              shareInvestorPct: p.shareInvestorPct,
              shareFarmerPct: p.shareFarmerPct,
              sharePlatformPct: p.sharePlatformPct,
            }}
          />
        )}
      </div>
      <p className="sr-only"><Link href="/paket">Kembali ke daftar paket</Link></p>
    </div>
  );
}
