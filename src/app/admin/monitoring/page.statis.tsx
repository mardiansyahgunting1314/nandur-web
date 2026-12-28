"use client";
import { layarAdmin as layar } from "@/layar/monitoring";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Monitoring kondisi" />;
}
