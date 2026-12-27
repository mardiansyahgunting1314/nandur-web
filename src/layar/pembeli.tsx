import type { Konteks } from "@/lib/konteks";

export async function layar(k: Konteks) {
  await k.wajibPeran("BUYER");
  return k.alih("/pembeli/pesanan");
}
