"use client";
import { layar } from "@/layar/paket-detail";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} param={{ id: "id" }} />;
}
