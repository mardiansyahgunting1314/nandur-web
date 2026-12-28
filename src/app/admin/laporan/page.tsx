import type { Metadata } from "next";
import { layar } from "@/layar/admin-laporan";
import { jalankanServer } from "@/lib/jalankan.server";

export const metadata: Metadata = { title: "Laporan Cultivator Online" };

type Props = { params: Promise<Record<string, string>>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function Halaman(props: Props) {
  return jalankanServer(layar, props);
}
