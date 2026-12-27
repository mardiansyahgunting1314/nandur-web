"use client";
import { layar } from "@/layar/penanam-pohon";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Detail pohon" param={{ id: "id" }} />;
}
