"use client";
import { layar } from "@/layar/admin-lahan";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Lahan" />;
}
