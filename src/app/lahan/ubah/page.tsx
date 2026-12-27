import type { Metadata } from "next";
import { layarUbah as layar } from "@/layar/lahan-form";
import { jalankanServer } from "@/lib/jalankan.server";

export const metadata: Metadata = { title: "Ubah lahan" };

type Props = { params: Promise<Record<string, string>>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function Halaman(props: Props) {
  return jalankanServer(layar, props);
}
