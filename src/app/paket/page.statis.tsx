"use client";
import { layar } from "@/layar/paket";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Paket tanam" />;
}
