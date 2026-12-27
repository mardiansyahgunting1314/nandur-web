import { layar } from "@/layar/beranda";
import { jalankanServer } from "@/lib/jalankan.server";


type Props = { params: Promise<Record<string, string>>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function Halaman(props: Props) {
  return jalankanServer(layar, props);
}
