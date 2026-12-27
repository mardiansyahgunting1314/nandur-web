import Link from "next/link";
import type { ComponentProps } from "react";
import { petaJalur } from "@/lib/jalur";

/** Tautan dalam aplikasi. Sama dengan next/link, tetapi jalurnya disesuaikan untuk target statis. */
export default function Taut({ href, ...lain }: Omit<ComponentProps<typeof Link>, "href"> & { href: string }) {
  return <Link href={petaJalur(href)} {...lain} />;
}
