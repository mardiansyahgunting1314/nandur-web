import { pengguna } from "@/lib/api.server";
import { demoAktif } from "@/lib/sesi/konfig";
import { KepalaTampil } from "./KepalaTampil";

export async function KepalaSitus() {
  return <KepalaTampil user={await pengguna()} coba={demoAktif()} />;
}
