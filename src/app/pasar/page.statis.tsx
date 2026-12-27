"use client";
import { layar } from "@/layar/pasar";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Pasar hasil panen" />;
}
