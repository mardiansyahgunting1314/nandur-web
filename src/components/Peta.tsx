"use client";
import { alamatPenuh } from "@/lib/jalur";
import "leaflet/dist/leaflet.css";
import { useEffect, useRef, useState } from "react";

export interface TitikPeta {
  lat: number;
  lng: number;
  judul: string;
  keterangan?: string;
  href?: string;
  warna?: string;
}

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

/** Peta Leaflet dengan ubin OpenStreetMap. Isi peta selalu punya padanan teks di halaman. */
export function Peta({ titik, tinggi = 360, label, zoomTunggal = 13 }: { titik: TitikPeta[]; tinggi?: number; label: string; zoomTunggal?: number }) {
  const wadah = useRef<HTMLDivElement>(null);
  const [gagal, setGagal] = useState(false);
  const kunci = JSON.stringify(titik);

  useEffect(() => {
    let peta: import("leaflet").Map | undefined;
    let batal = false;
    const daftar = JSON.parse(kunci) as TitikPeta[];
    import("leaflet")
      .then((mod) => {
        const L = mod.default ?? mod;
        if (batal || !wadah.current) return;
        peta = L.map(wadah.current, { scrollWheelZoom: false });
        L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">Kontributor OpenStreetMap</a>',
        }).addTo(peta);
        const batas: [number, number][] = [];
        for (const t of daftar) {
          const tanda = L.circleMarker([t.lat, t.lng], {
            radius: 9,
            color: "#FFFFFF",
            weight: 2,
            fillColor: t.warna ?? "#1D5B43",
            fillOpacity: 1,
          }).addTo(peta);
          const isi =
            `<strong>${esc(t.judul)}</strong>` +
            (t.keterangan ? `<br>${esc(t.keterangan)}` : "") +
            (t.href ? `<br><a href="${esc(alamatPenuh(t.href))}">Lihat rincian</a>` : "");
          tanda.bindPopup(isi);
          batas.push([t.lat, t.lng]);
        }
        if (batas.length === 1) peta.setView(batas[0], zoomTunggal);
        else if (batas.length > 1) peta.fitBounds(batas, { padding: [36, 36], maxZoom: 18 });
        else peta.setView([-2.5, 118], 4);
      })
      .catch(() => setGagal(true));
    return () => {
      batal = true;
      peta?.remove();
    };
  }, [kunci, zoomTunggal]);

  if (gagal) {
    return (
      <div role="alert" className="rounded-xl border border-garis bg-putih p-5 text-sm text-lumut" style={{ minHeight: 120 }}>
        Peta tidak bisa dimuat. Lokasi tetap bisa dibaca pada daftar di bawah.
      </div>
    );
  }
  return (
    <div
      ref={wadah}
      role="region"
      aria-label={label}
      className="relative z-0 w-full overflow-hidden rounded-xl border border-garis"
      style={{ height: tinggi }}
    />
  );
}
