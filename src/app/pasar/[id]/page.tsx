import type { Metadata } from "next";
import { ambilPublik } from "@/lib/api.server";
import { layar } from "@/layar/pasar-detail";
import { jalankanServer } from "@/lib/jalankan.server";
import type { Listing } from "@/lib/types";

type Props = { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await ambilPublik<Listing>(`/listings/${encodeURIComponent((await params).id)}`);
  return { title: r.ok ? r.data.title : "Hasil panen" };
}

export default function Halaman(props: Props) {
  return jalankanServer(layar, props);
}
