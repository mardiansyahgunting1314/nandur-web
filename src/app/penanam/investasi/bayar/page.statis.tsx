"use client";
import { layar } from "@/layar/penanam-bayar";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Bayar (simulasi)" param={{ id: "id" }} />;
}
