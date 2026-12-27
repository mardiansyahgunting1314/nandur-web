import Link from "@/components/Taut";

/** `tetap`: saringan lain yang ikut dibawa saat tab berganti, mis. `{ species: "sengon" }`. */
export function TabSaring({ dasar, nama, kini, pilihan, label, tetap }: { dasar: string; nama: string; kini?: string; pilihan: { value: string; label: string }[]; label: string; tetap?: Record<string, string | undefined> }) {
  const alamat = (nilai: string) => {
    const q = new URLSearchParams();
    if (nilai) q.set(nama, nilai);
    for (const [k, v] of Object.entries(tetap ?? {})) if (v) q.set(k, v);
    const s = q.toString();
    return s ? `${dasar}?${s}` : dasar;
  };
  const semua = [{ value: "", label: "Semua" }, ...pilihan];
  return (
    <nav aria-label={label} className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex gap-2 whitespace-nowrap">
        {semua.map((p) => {
          const aktif = (kini ?? "") === p.value;
          return (
            <li key={p.value}>
              <Link
                href={alamat(p.value)}
                aria-current={aktif ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold ${aktif ? "border-daun-900 bg-daun-900 text-putih" : "border-lumut bg-putih text-daun-900 hover:bg-daun-100"}`}
              >
                {p.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
