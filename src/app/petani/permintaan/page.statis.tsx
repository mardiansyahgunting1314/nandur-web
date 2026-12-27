"use client";
import { layar } from "@/layar/petani-permintaan";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Permintaan pembeli" />;
}
