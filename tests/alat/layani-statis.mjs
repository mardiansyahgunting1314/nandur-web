// Server berkas statis polos untuk mencoba hasil `npm run build:statis` seperti di GitHub Pages:
// berkas dilayani di bawah awalan (bawaan /nandur-web), folder tanpa garis miring dialihkan,
// dan alamat yang tidak ada dijawab 404 dengan isi 404.html. Tidak ada logika aplikasi di sini.
import { createReadStream, existsSync, statSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const AKAR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..", process.env.STATIS_DIR ?? "out");
const AWALAN = (process.env.NANDUR_BASE_PATH ?? "/nandur-web").replace(/\/+$/, "");
const PORT = Number(process.env.PORT ?? 3320);
const JENIS = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".css": "text/css; charset=utf-8",
  ".json": "application/json", ".txt": "text/plain; charset=utf-8", ".svg": "image/svg+xml", ".png": "image/png",
  ".ico": "image/x-icon", ".woff2": "font/woff2", ".woff": "font/woff", ".map": "application/json",
};

function kirim(res, status, berkas) {
  res.writeHead(status, { "content-type": JENIS[path.extname(berkas)] ?? "application/octet-stream", "cache-control": "no-store" });
  createReadStream(berkas).pipe(res);
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://x");
  let nama;
  try {
    nama = decodeURIComponent(url.pathname);
  } catch {
    nama = url.pathname;
  }
  const tidakAda = () => {
    const f = path.join(AKAR, "404.html");
    if (existsSync(f)) kirim(res, 404, f);
    else res.writeHead(404).end("404");
  };
  if (nama === "/" && AWALAN) return res.writeHead(302, { location: `${AWALAN}/` }).end();
  if (nama !== AWALAN && !nama.startsWith(`${AWALAN}/`)) return tidakAda();
  const berkas = path.join(AKAR, nama.slice(AWALAN.length));
  if (!berkas.startsWith(AKAR)) return tidakAda();
  if (existsSync(berkas) && statSync(berkas).isDirectory()) {
    if (!nama.endsWith("/")) return res.writeHead(301, { location: `${nama}/${url.search}` }).end();
    const indeks = path.join(berkas, "index.html");
    return existsSync(indeks) ? kirim(res, 200, indeks) : tidakAda();
  }
  if (existsSync(berkas)) return kirim(res, 200, berkas);
  return tidakAda();
});

server.listen(PORT, "127.0.0.1", () => console.log(`demo statis di http://localhost:${PORT}${AWALAN}/`));
for (const s of ["SIGTERM", "SIGINT"]) process.on(s, () => server.close(() => process.exit(0)));
