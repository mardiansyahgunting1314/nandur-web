import Link from "@/components/Taut";
import { tanggalJam } from "@/lib/format";
import { tautanKabar } from "@/lib/kabar";
import type { Notification, Role } from "@/lib/types";
import { TombolAksi } from "./TombolAksi";

export function KabarTerbaru({ kabar, peran }: { kabar: Notification[]; peran: Role }) {
  if (kabar.length === 0) {
    return <p className="rounded-xl border border-dashed border-[#8a9a90] bg-putih p-5 text-sm text-lumut">Belum ada kabar. Kabar muncul saat petani mengirim laporan atau status investasi Anda berubah.</p>;
  }
  return (
    <ul className="kartu divide-y divide-garis">
      {kabar.map((k) => {
        const tautan = tautanKabar(k.link, peran);
        return (
          <li key={k.id} className="p-4">
            <p className="flex items-start gap-2 font-semibold">
              {!k.readAt ? <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-kunyit-500" aria-hidden /> : null}
              <span>{k.title}{!k.readAt ? <span className="sr-only"> (belum dibaca)</span> : null}</span>
            </p>
            <p className="mt-1 text-sm">{k.body}</p>
            <p className="mt-1 text-xs text-lumut">{tanggalJam(k.createdAt)}</p>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
              {tautan ? <Link href={tautan} className="tautan">Buka</Link> : null}
              {!k.readAt ? <TombolAksi jalur={`notifications/${k.id}/read`} teks="Tandai sudah dibaca" ragam="polos" className="min-h-9 text-xs" /> : null}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
