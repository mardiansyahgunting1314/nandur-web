import type { Metadata } from "next";
import { ambilPublik } from "@/lib/api.server";
import { layar } from "@/layar/paket-detail";
import { jalankanServer } from "@/lib/jalankan.server";
import type { Package } from "@/lib/types";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await ambilPublik<Package>(`/packages/${encodeURIComponent((await params).id)}`);
  return { title: r.ok ? r.data.title : "Paket tanam" };
}

export default function Halaman(props: Props) {
  return jalankanServer(layar, props);
}
