"use client";
import { layar } from "@/layar/admin-pesanan";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Pesanan" />;
}
