"use client";
import { layar as layar } from "@/layar/petani-verifikasi";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layar} judul="Verifikasi akun Cultivator Online" />;
}
