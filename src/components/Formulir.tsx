"use client";
import { useSyncExternalStore, type ComponentProps } from "react";

const langganan = () => () => {};

/** false pada HTML dari server, true begitu halaman ini benar-benar bisa menanggapi ketukan. */
export function useSiap(): boolean {
  return useSyncExternalStore(langganan, () => true, () => false);
}

/**
 * Formulir yang baru bisa dikirim setelah halaman siap. Tanpa ini, ketukan di HP atau internet lambat
 * dikirim oleh peramban sendiri: halaman dimuat ulang, isian hilang, dan isinya muncul di alamat.
 * method="post" menjaga supaya kata sandi tidak pernah masuk ke alamat.
 */
export function Formulir({ className = "", children, ...sisa }: Omit<ComponentProps<"form">, "method" | "action">) {
  const siap = useSiap();
  return (
    <form method="post" {...sisa}>
      <fieldset disabled={!siap} className={`min-w-0 ${className}`}>{children}</fieldset>
    </form>
  );
}
