#!/usr/bin/env node
/*
 * Mock API NANDUR v1 untuk pengujian web. Mengikuti docs/KONTRAK-API.md.
 * Tanpa dependensi, data di memori. Jalankan: PORT=4000 node tests/mock/server.mjs
 *
 * Berkas ini hanya adaptor HTTP. Semua logika, data contoh, dan daftar ID contoh ada di
 * src/tiruan/inti.mjs, yang juga dipakai langsung di peramban untuk demo statis.
 *
 * Env: PORT (4000), MOCK_ACCESS_TTL_S (900), PAYMENTS_MODE (simulated), DEMO_MODE (true)
 * Bantuan uji (di luar /v1): GET /__mock/stats, POST /__mock/reset, POST /__mock/expire-access
 */
import http from 'node:http';
import { buatBackend } from '../../src/tiruan/inti.mjs';

const PORT = Number(process.env.PORT || 4000);
const backend = buatBackend({
  dasarBerkas: `http://127.0.0.1:${PORT}/v1`,
  ttlAksesDetik: Number(process.env.MOCK_ACCESS_TTL_S || 900),
  modeDemo: (process.env.DEMO_MODE || 'true') !== 'false',
  modeBayar: process.env.PAYMENTS_MODE || 'simulated',
});

const TIDAK_ADA = { error: { code: 'NOT_FOUND', message: 'Alamat tidak ditemukan.' } };

function send(res, status, body, headers = {}) {
  if (body === undefined) { res.writeHead(status, headers); return res.end(); }
  const buf = Buffer.isBuffer(body) ? body : Buffer.from(JSON.stringify(body));
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'content-length': buf.length, ...headers }); res.end(buf);
}
/** Mengumpulkan isi permintaan; null bila melewati batas. */
function readBody(req, limit) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0; let over = false;
    req.on('data', (ch) => { size += ch.length; if (size > limit) over = true; else chunks.push(ch); });
    req.on('end', () => resolve(over ? null : Buffer.concat(chunks)));
    req.on('error', reject);
  });
}
/** Mengurai multipart/form-data; null bila bukan multipart atau tanpa boundary. */
function parseMultipart(buf, ctype) {
  const m = /boundary=(?:"([^"]+)"|([^;\s]+))/i.exec(ctype || ''); if (!/multipart\/form-data/i.test(ctype || '') || !m) return null;
  const b = Buffer.from('--' + (m[1] || m[2])); const parts = {}; let pos = buf.indexOf(b);
  while (pos !== -1) {
    const start = pos + b.length; if (buf.toString('latin1', start, start + 2) === '--') break;
    const next = buf.indexOf(b, start); if (next === -1) break;
    const part = buf.subarray(start + 2, next - 2); const he = part.indexOf('\r\n\r\n');
    if (he !== -1) { const head = part.toString('utf8', 0, he); const name = /\bname="([^"]*)"/.exec(head)?.[1]; if (name) parts[name] = { filename: /filename="([^"]*)"/.exec(head)?.[1], data: part.subarray(he + 4) }; }
    pos = next;
  }
  return parts;
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://x'); const path = url.pathname.replace(/\/+$/, '') || '/';
  if (path.startsWith('/__mock/')) {
    if (req.method === 'GET' && path === '/__mock/stats') return send(res, 200, backend.statistik());
    if (req.method === 'POST' && path === '/__mock/reset') { backend.atur(); return send(res, 200, { ok: true }); }
    if (req.method === 'POST' && path === '/__mock/expire-access') { backend.habiskanAkses(); return send(res, 200, { ok: true }); }
    return send(res, 404, TIDAK_ADA);
  }
  if (!path.startsWith('/v1/')) return send(res, 404, TIDAK_ADA);

  const permintaan = { method: req.method, jalur: path.slice(3), query: Object.fromEntries(url.searchParams), token: /^Bearer\s+(.+)$/i.exec(req.headers.authorization || '')?.[1], agen: req.headers['user-agent'] };
  if (!['GET', 'HEAD'].includes(req.method)) {
    const ctype = req.headers['content-type'] || ''; const multipart = /multipart\/form-data/i.test(ctype);
    const raw = await readBody(req, multipart ? 8 * 1024 * 1024 + 65536 : 1024 * 1024);
    if (raw === null) permintaan.badanTidakSah = 'BESAR';
    else if (multipart) {
      const parts = parseMultipart(raw, ctype);
      if (parts) permintaan.berkas = { bytes: new Uint8Array(parts.file?.data ?? []), nama: parts.file?.filename, visibility: parts.visibility?.data.toString('utf8') };
    } else if (raw.length) { try { permintaan.body = JSON.parse(raw.toString('utf8')); } catch { permintaan.badanTidakSah = 'JSON'; } }
  }

  const hasil = backend.tangani(permintaan);
  if (hasil.berkas) return send(res, hasil.status, Buffer.from(hasil.berkas.bytes), { 'content-type': hasil.berkas.jenis, 'cache-control': hasil.berkas.privat ? 'private, no-store' : 'public, max-age=3600', 'x-content-type-options': 'nosniff' });
  return send(res, hasil.status, hasil.body);
}

const server = http.createServer((req, res) => {
  handle(req, res).catch((err) => {
    if (!req.readableEnded) req.resume();
    console.error(err);
    send(res, 500, { error: { code: 'INTERNAL', message: 'Terjadi gangguan di server. Coba lagi sebentar lagi.' } });
  });
});
server.listen(PORT, '127.0.0.1', () => console.log(`mock listening on ${PORT}`));
for (const sig of ['SIGTERM', 'SIGINT']) process.on(sig, () => { server.closeAllConnections?.(); server.close(() => process.exit(0)); });
