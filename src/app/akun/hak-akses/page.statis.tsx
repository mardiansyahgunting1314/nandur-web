"use client";
import { layarHakAkses } from "@/layar/akun";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layarHakAkses} judul="Hak akses" />;
}
