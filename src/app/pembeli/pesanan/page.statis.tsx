"use client";
import { layar } from "@/layar/pembeli-pesanan";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Pesanan saya" />;
}
