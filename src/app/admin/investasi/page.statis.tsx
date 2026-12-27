"use client";
import { layar } from "@/layar/admin-investasi";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Investasi dan pencairan" />;
}
