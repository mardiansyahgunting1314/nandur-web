import { pengguna } from "@/lib/api.server";
import { KepalaTampil } from "./KepalaTampil";

export async function KepalaSitus() {
  return <KepalaTampil user={await pengguna()} />;
}
