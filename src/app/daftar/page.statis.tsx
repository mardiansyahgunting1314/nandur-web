"use client";
import { layar } from "@/layar/daftar";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Daftar" />;
}
