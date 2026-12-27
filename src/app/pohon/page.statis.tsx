"use client";
import { layar } from "@/layar/pohon";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Jenis pohon" />;
}
