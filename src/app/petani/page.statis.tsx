"use client";
import { layar } from "@/layar/petani";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Ringkasan Cultivator Online" />;
}
