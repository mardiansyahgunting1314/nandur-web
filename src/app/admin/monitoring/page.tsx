import type { Metadata } from "next";
import { layarAdmin as layar } from "@/layar/monitoring";
import { jalankanServer } from "@/lib/jalankan.server";

export const metadata: Metadata = { title: "Monitoring kondisi" };

type Props = { params: Promise<Record<string, string>>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function Halaman(props: Props) {
  return jalankanServer(layar, props);
}
