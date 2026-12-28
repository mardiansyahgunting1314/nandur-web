import { angka } from "@/lib/format";

/** Porsi bagi hasil dari data paket/investasi. Lebar batang mengikuti persen dari server. */
export function BagiHasil({ penanam, petani, nandur }: { penanam: number; petani: number; nandur: number }) {
  const bagian = [
    { nama: "Penanam (Anda)", pct: penanam, kelas: "bg-daun-900" },
    { nama: "Cultivator Online", pct: petani, kelas: "bg-daun-500" },
    { nama: "NANDUR", pct: nandur, kelas: "bg-kunyit-500" },
  ];
  return (
    <div className="mt-4">
      <div aria-hidden className="flex h-4 gap-0.5 overflow-hidden rounded-sm">
        {bagian.map((b) => (
          <span key={b.nama} className={b.kelas} style={{ width: `${Math.max(0, b.pct)}%` }} />
        ))}
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-3 text-sm">
        {bagian.map((b) => (
          <div key={b.nama}>
            <dt className="flex items-center gap-1.5 text-lumut">
              <span aria-hidden className={`h-2.5 w-2.5 shrink-0 rounded-sm ${b.kelas}`} />
              {b.nama}
            </dt>
            <dd className="angka font-display text-xl font-semibold text-daun-900">{angka(b.pct, 1)}%</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-lumut">Dihitung dari hasil penjualan setelah dipotong komisi penjualan 5%.</p>
    </div>
  );
}
