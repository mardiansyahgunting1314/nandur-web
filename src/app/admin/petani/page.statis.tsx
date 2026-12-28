"use client";
import { layar } from "@/layar/admin-petani";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Cultivator Online" />;
}
