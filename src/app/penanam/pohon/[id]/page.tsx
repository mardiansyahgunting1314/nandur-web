import type { Metadata } from "next";
import { layar } from "@/layar/penanam-pohon";
import { jalankanServer } from "@/lib/jalankan.server";

export const metadata: Metadata = { title: "Detail pohon" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function Halaman(props: Props) {
  return jalankanServer(layar, props);
}
