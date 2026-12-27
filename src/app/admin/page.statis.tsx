"use client";
import { layar } from "@/layar/admin";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Ringkasan admin" />;
}
