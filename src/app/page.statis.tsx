"use client";
import { layar } from "@/layar/beranda";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} />;
}
