import { JudulHalaman } from "@/components/Keadaan";
import { PanelDebug } from "@/components/PanelDebug";
import type { Konteks } from "@/lib/konteks";
import { label } from "@/lib/labels";

/** Menu Debug: hanya ada pada mode demo. Tidak pernah memuat kata sandi, token, kode, email, atau nomor identitas. */
export async function layar(k: Konteks) {
  if (!k.demo) k.tidakAda();
  const user = await k.pengguna();
  return (
    <div className="wadah py-10">
      <JudulHalaman eyebrow="Mode demo" judul="Menu Debug">
        Keterangan teknis untuk membantu mencari sebab bila ada yang tidak berjalan. Salin lalu kirim ke tim NANDUR saat melapor masalah.
      </JudulHalaman>
      <div className="mt-6">
        <PanelDebug nama={user?.name ?? null} peran={user ? label("role", user.role) : null} />
      </div>
    </div>
  );
}
