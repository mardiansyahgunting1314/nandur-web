"use client";
import { layarKeamanan } from "@/layar/akun";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layarKeamanan} judul="Keamanan" />;
}
