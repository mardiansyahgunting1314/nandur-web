"use client";
import { layar as layar } from "@/layar/lahan";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Lahan saya" />;
}
