import type { Metadata } from "next";
import { layar } from "@/layar/lupa-sandi";
import { jalankanServer } from "@/lib/jalankan.server";

export const metadata: Metadata = { title: "Lupa kata sandi" };

type Props = { params: Promise<Record<string, string>>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function Halaman(props: Props) {
  return jalankanServer(layar, props);
}
