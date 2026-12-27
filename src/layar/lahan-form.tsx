import Link from "@/components/Taut";
import { FormLahan } from "@/components/FormLahan";
import { Gagal, Pesan } from "@/components/Keadaan";
import { satu } from "@/lib/halaman";
import type { Konteks } from "@/lib/konteks";
import type { Land } from "@/lib/types";

function Bingkai({ judul, keterangan, children }: { judul: string; keterangan: string; children: React.ReactNode }) {
  return (
    <div className="wadah py-10">
      <div className="mx-auto max-w-3xl">
        <nav aria-label="Jejak" className="text-sm text-lumut">
          <Link href="/lahan" className="tautan">Lahan saya</Link>
          <span aria-hidden className="mx-2">/</span>
          <span>{judul}</span>
        </nav>
        <h1 className="mt-3 text-2xl">{judul}</h1>
        <p className="mt-2 text-lumut">{keterangan}</p>
        <div className="mt-6">{children}</div>
      </div>
    </div>
  );
}

/** /lahan/baru */
export async function layarBaru(k: Konteks) {
  await k.wajibPeran("INVESTOR", "FARMER");
  return (
    <Bingkai judul="Tambah lahan" keterangan="Tiga bagian singkat: lokasi, kondisi lahan, lalu foto dan dokumen. Anda bisa menyimpan dulu sebagai draf.">
      <div className="kartu kaca-tebal p-5"><FormLahan /></div>
    </Bingkai>
  );
}

/** /lahan/ubah?id= */
export async function layarUbah(k: Konteks) {
  await k.wajibPeran("INVESTOR", "FARMER");
  const id = satu(k.cari.id);
  if (!id) return k.tidakAda();
  const r = await k.ambil<Land>(`/lands/${encodeURIComponent(id)}`);
  if (!r.ok) {
    if (r.galat.status === 404 || r.galat.status === 403) k.tidakAda();
    return <Bingkai judul="Ubah lahan" keterangan=""><Gagal pesan={r.galat.message} ulang={`/lahan/ubah?id=${id}`} /></Bingkai>;
  }
  const l = r.data;
  if (l.status !== "DRAFT" && l.status !== "REJECTED") {
    return (
      <Bingkai judul={l.name} keterangan="">
        <Pesan jenis="info">
          {l.status === "SUBMITTED" ? "Lahan ini sedang diperiksa admin, jadi belum bisa diubah." : "Lahan ini sudah terverifikasi dan tidak bisa diubah dari sini."}{" "}
          <Link href="/lahan" className="tautan">Kembali ke Lahan saya</Link>
        </Pesan>
      </Bingkai>
    );
  }
  return (
    <Bingkai
      judul={l.status === "REJECTED" ? `Perbaiki ${l.name}` : `Lanjutkan ${l.name}`}
      keterangan={l.status === "REJECTED" ? "Perbaiki bagian yang disebut admin, lalu ajukan lagi." : "Lengkapi datanya, lalu ajukan untuk diperiksa."}
    >
      <div className="space-y-4">
        {l.status === "REJECTED" && l.rejectionReason ? (
          <Pesan jenis="gagal"><span className="font-semibold">Alasan ditolak:</span> {l.rejectionReason}</Pesan>
        ) : null}
        <div className="kartu kaca-tebal p-5"><FormLahan key={l.id} lahan={l} /></div>
      </div>
    </Bingkai>
  );
}
