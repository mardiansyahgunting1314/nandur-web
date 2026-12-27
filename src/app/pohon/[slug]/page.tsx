import type { Metadata } from "next";
import { ambilPublik } from "@/lib/api.server";
import { layar } from "@/layar/pohon-detail";
import { jalankanServer } from "@/lib/jalankan.server";
import type { Species } from "@/lib/types";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await ambilPublik<Species>(`/species/${encodeURIComponent((await params).slug)}`);
  return { title: r.ok ? r.data.name : "Jenis pohon" };
}

export default function Halaman(props: Props) {
  return jalankanServer(layar, props);
}
