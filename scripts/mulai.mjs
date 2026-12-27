// Menjalankan hasil build standalone secara lokal, sama seperti di kontainer.
// Server standalone tidak membawa berkas statis, jadi disalin dulu ke sebelahnya.
import { cpSync, existsSync } from "node:fs";
import { spawn } from "node:child_process";

const akar = new URL("../", import.meta.url);
const standalone = new URL(".next/standalone/", akar);
if (!existsSync(new URL("server.js", standalone))) {
  console.error("Hasil build belum ada. Jalankan `npm run build` lebih dulu.");
  process.exit(1);
}
cpSync(new URL("public/", akar), new URL("public/", standalone), { recursive: true });
cpSync(new URL(".next/static/", akar), new URL(".next/static/", standalone), { recursive: true });

const anak = spawn(process.execPath, ["server.js"], {
  cwd: standalone,
  stdio: "inherit",
  env: { ...process.env, PORT: process.env.PORT ?? "3000", HOSTNAME: process.env.HOSTNAME_BIND ?? "0.0.0.0" },
});
for (const sinyal of ["SIGINT", "SIGTERM"]) process.on(sinyal, () => anak.kill(sinyal));
anak.on("exit", (kode) => process.exit(kode ?? 0));
