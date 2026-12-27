"use client";
import { layar } from "@/layar/admin-buku-dana";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Buku dana" />;
}
