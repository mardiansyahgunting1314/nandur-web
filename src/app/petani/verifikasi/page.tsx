import type { Metadata } from "next";
import { layar as layar } from "@/layar/petani-verifikasi";
import { jalankanServer } from "@/lib/jalankan.server";

export const metadata: Metadata = { title: "Verifikasi akun Cultivator Online" };

type Props = { params: Promise<Record<string, string>>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export default function Halaman(props: Props) {
  return jalankanServer(layar, props);
}
