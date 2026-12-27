import Link from "@/components/Taut";

export function TabSaring({ dasar, nama, kini, pilihan, label }: { dasar: string; nama: string; kini?: string; pilihan: { value: string; label: string }[]; label: string }) {
  const semua = [{ value: "", label: "Semua" }, ...pilihan];
  return (
    <nav aria-label={label} className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
      <ul className="flex gap-2 whitespace-nowrap">
        {semua.map((p) => {
          const aktif = (kini ?? "") === p.value;
          return (
            <li key={p.value}>
              <Link
                href={p.value ? `${dasar}?${nama}=${p.value}` : dasar}
                aria-current={aktif ? "page" : undefined}
                className={`inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold ${aktif ? "border-daun-900 bg-daun-900 text-putih" : "border-[#8a9a90] bg-putih text-daun-900 hover:bg-daun-100"}`}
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
