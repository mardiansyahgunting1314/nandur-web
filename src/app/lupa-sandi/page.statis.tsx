"use client";
import { layar } from "@/layar/lupa-sandi";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Lupa kata sandi" />;
}
