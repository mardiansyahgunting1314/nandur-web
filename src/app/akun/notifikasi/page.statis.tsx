"use client";
import { layarNotifikasi } from "@/layar/akun";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layarNotifikasi} judul="Notifikasi" />;
}
