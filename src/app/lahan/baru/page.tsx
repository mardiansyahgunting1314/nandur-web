import type { Metadata } from "next";
import { layarBaru as layar } from "@/layar/lahan-form";
import { jalankanServer } from "@/lib/jalankan.server";

export const metadata: Metadata = { title: "Tambah lahan" };

type Props = { params: Promise<Record<string, string>>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function Halaman(props: Props) {
  return jalankanServer(layar, props);
}
