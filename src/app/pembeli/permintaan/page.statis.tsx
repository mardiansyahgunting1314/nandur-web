"use client";
import { layar } from "@/layar/pembeli-permintaan";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Permintaan saya" />;
}
