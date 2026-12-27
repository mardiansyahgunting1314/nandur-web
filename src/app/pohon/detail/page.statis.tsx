"use client";
import { layar } from "@/layar/pohon-detail";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} param={{ slug: "slug" }} />;
}
