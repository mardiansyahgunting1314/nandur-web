import type { Metadata } from "next";
import { layarNotifikasi } from "@/layar/akun";
import { jalankanServer } from "@/lib/jalankan.server";

export const metadata: Metadata = { title: "Notifikasi" };

type Props = { params: Promise<Record<string, string>>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function Halaman(props: Props) {
  return jalankanServer(layarNotifikasi, props);
}
