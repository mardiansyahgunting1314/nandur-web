"use client";
import { layar } from "@/layar/admin-laporan";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Laporan Cultivator Online" />;
}
