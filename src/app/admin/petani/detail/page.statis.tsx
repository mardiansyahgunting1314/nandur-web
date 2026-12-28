"use client";
import { layar } from "@/layar/admin-petani-detail";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Periksa Cultivator Online" param={{ id: "id" }} />;
}
