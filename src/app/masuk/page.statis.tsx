"use client";
import { layar } from "@/layar/masuk";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Masuk" />;
}
