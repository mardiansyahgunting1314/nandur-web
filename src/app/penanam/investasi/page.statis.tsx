"use client";
import { layar } from "@/layar/penanam-investasi";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Detail investasi" param={{ id: "id" }} />;
}
