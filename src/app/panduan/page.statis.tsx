"use client";
import { layar } from "@/layar/panduan";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Panduan perawatan" />;
}
