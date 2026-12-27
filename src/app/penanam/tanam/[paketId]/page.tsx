import type { Metadata } from "next";
import { layar } from "@/layar/penanam-tanam";
import { jalankanServer } from "@/lib/jalankan.server";

export const metadata: Metadata = { title: "Tanam" };

type Props = { params: Promise<{ paketId: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function Halaman(props: Props) {
  return jalankanServer(layar, props);
}
