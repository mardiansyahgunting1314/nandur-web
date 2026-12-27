"use client";
import { layar } from "@/layar/penanam";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Ringkasan penanam" />;
}
