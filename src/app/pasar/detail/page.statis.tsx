"use client";
import { layar } from "@/layar/pasar-detail";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} param={{ id: "id" }} />;
}
