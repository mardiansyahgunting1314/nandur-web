"use client";
import { layar } from "@/layar/penanam-tanam";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Tanam" param={{ paketId: "paketId" }} />;
}
