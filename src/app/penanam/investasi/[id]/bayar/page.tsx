import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { Gagal } from "@/components/Keadaan";
import { LangkahTanam } from "@/components/LangkahTanam";
import { TombolAksi } from "@/components/TombolAksi";
import { ambil, wajibPeran } from "@/lib/api.server";
import { angka, rupiah } from "@/lib/format";
import type { Investment } from "@/lib/types";

export const metadata: Metadata = { title: "Bayar (simulasi)" };

export default async function Bayar({ params }: { params: Promise<{ id: string }> }) {
  await wajibPeran("INVESTOR");
  const { id } = await params;
  const r = await ambil<Investment>(`/investments/${encodeURIComponent(id)}`);
  if (!r.ok) {
    if (r.galat.status === 404) notFound();
    return <div className="wadah py-10"><Gagal pesan={r.galat.message} ulang={`/penanam/investasi/${id}/bayar`} /></div>;
  }
  const inv = r.data;
  if (inv.status !== "PENDING_PAYMENT") redirect(`/penanam/investasi/${inv.id}`);
  return (
    <div className="wadah py-8">
      <div className="mx-auto max-w-2xl">
        <p className="eyebrow">Tanam · {inv.code}</p>
        <h1 className="mt-1 text-2xl">{inv.package.title}</h1>
        <div className="mt-6"><LangkahTanam kini={4} /></div>
        <div className="kartu mt-5 p-5 sm:p-6">
          <h2 className="text-xl">Bayar dana titipan</h2>
          <p className="mt-3 rounded-md border border-kunyit-500 bg-kunyit-100 p-3 text-sm font-semibold text-daun-900">
            Ini simulasi, tidak ada uang yang berpindah. Tombol di bawah hanya menandai pesanan Anda sebagai sudah dibayar.
          </p>
          <dl className="mt-4 divide-y divide-garis border-y border-garis text-sm">
            <div className="flex justify-between gap-4 py-2.5"><dt className="text-lumut">Jumlah pohon</dt><dd className="angka font-semibold">{angka(inv.treeCount)} pohon</dd></div>
            <div className="flex justify-between gap-4 py-2.5"><dt className="text-lumut">Biaya pohon dan perawatan</dt><dd className="angka font-semibold">{rupiah(inv.subtotal)}</dd></div>
            <div className="flex justify-between gap-4 py-2.5"><dt className="text-lumut">Biaya pengelolaan NANDUR</dt><dd className="angka font-semibold">{rupiah(inv.managementFee)}</dd></div>
            <div className="flex justify-between gap-4 py-3"><dt className="font-semibold">Total</dt><dd className="angka font-display text-2xl font-bold text-daun-900">{rupiah(inv.total)}</dd></div>
          </dl>
          <p className="mt-3 text-sm text-lumut">Tempat untuk pohon Anda sudah dipesan. Bila Anda membatalkan, tempat itu dikembalikan ke paket.</p>
          <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row sm:items-start sm:justify-between">
            <TombolAksi
              jalur={`investments/${inv.id}/cancel`}
              teks="Batalkan pesanan"
              ragam="bahaya"
              setelah="/penanam"
              konfirmasi={{
                judul: "Batalkan pesanan ini?",
                teksYa: "Ya, batalkan",
                bahaya: true,
                isi: <p>Pesanan {inv.code} akan dibatalkan dan tempat {angka(inv.treeCount)} pohon dikembalikan ke paket. Tindakan ini tidak bisa diurungkan.</p>,
              }}
            />
            <TombolAksi
              jalur={`investments/${inv.id}/pay-simulated`}
              teks="Bayar (simulasi)"
              className="min-h-12 px-6"
              setelah={`/penanam/investasi/${inv.id}?baru=1`}
              konfirmasi={{
                judul: "Tandai sebagai sudah dibayar?",
                teksYa: `Ya, bayar ${rupiah(inv.total)} (simulasi)`,
                isi: (
                  <>
                    <p>Dana titipan sebesar <strong className="angka">{rupiah(inv.total)}</strong> akan dicatat untuk {inv.code}.</p>
                    <p className="font-semibold">Simulasi: tidak ada uang yang berpindah dari rekening Anda.</p>
                  </>
                ),
              }}
            />
          </div>
        </div>
        <p className="mt-4 text-center text-sm"><Link href="/penanam" className="tautan">Bayar nanti, kembali ke ringkasan</Link></p>
      </div>
    </div>
  );
}
