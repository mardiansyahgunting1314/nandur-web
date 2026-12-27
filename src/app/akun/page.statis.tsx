"use client";
import { layarProfil } from "@/layar/akun";
import { HalamanStatis } from "@/statis/HalamanStatis";

export default function Halaman() {
  return <HalamanStatis layar={layarProfil} judul="Profil" />;
}
