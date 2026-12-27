"use client";
import { layarBaru as layar } from "@/layar/lahan-form";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Tambah lahan" />;
}
