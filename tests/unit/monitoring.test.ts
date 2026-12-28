import { describe, expect, it } from "vitest";
import { buatBackend } from "@/tiruan/inti.mjs";
import { tautanKabar } from "@/lib/kabar";

type B = ReturnType<typeof buatBackend>;
const PNG = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));
const isi = <T,>(r: { body?: unknown }) => (r.body as { data: T }).data;
const hari = (n: number) => new Date(Date.now() + 7 * 36e5 - n * 864e5).toISOString().slice(0, 10);

function masuk(b: B, role?: string): string {
  const a = isi<{ accessToken: string }>(b.tangani({ method: "POST", jalur: "/auth/login", body: { email: "demo@nandur.com", password: "user123" } })).accessToken;
  return role ? isi<{ accessToken: string }>(b.tangani({ method: "POST", jalur: "/demo/switch-role", token: a, body: { role } })).accessToken : a;
}
type Jadwal = { investmentId: string; treeCount: number; lastVisitOn: string | null; nextVisitOn: string; overdue: boolean };
const jadwal = (b: B, t: string) => isi<Jadwal[]>(b.tangani({ method: "GET", jalur: "/monitoring/schedule", token: t }));

describe("monitoring kondisi", () => {
  it("mencatat kunjungan, memajukan jadwal, dan terlihat oleh penanam", () => {
    const b = buatBackend();
    const tim = masuk(b, "MONITOR");
    const [kebun] = jadwal(b, tim);
    const foto = isi<{ id: string }>(b.tangani({ method: "POST", jalur: "/uploads", token: tim, berkas: { bytes: PNG, nama: "a.png", visibility: "PUBLIC" } })).id;
    const kirim = (ubah: object = {}) =>
      b.tangani({ method: "POST", jalur: "/monitoring/inspections", token: tim, body: { investmentId: kebun.investmentId, visitedOn: hari(0), aliveCount: 4, avgHeightCm: 130, avgDiameterCm: null, condition: "CUKUP", notes: "Satu pohon mati.", photoIds: [foto], ...ubah } });

    for (const ubah of [{ aliveCount: kebun.treeCount + 1 }, { visitedOn: hari(-1) }, { visitedOn: hari(4000) }, { visitedOn: "kemarin" }, { photoIds: [] }, { notes: " " }, { condition: "BAGUS" }])
      expect(kirim(ubah).status, JSON.stringify(ubah)).toBe(400);
    expect(kirim().status).toBe(201);
    expect(kirim().status).toBe(409);
    expect(jadwal(b, tim)[0]).toMatchObject({ lastVisitOn: hari(0), overdue: false });

    const penanam = masuk(b);
    const hasil = isi<{ aliveCount: number; monitor: { name: string } }[]>(b.tangani({ method: "GET", jalur: `/investments/${kebun.investmentId}/inspections`, token: penanam }));
    expect(hasil).toHaveLength(2);
    expect(hasil[0]).toMatchObject({ aliveCount: 4, monitor: { name: "Tim Monitoring Contoh" } });
    const kabar = isi<{ title: string; link: string }[]>(b.tangani({ method: "GET", jalur: "/notifications", token: penanam })).find((n) => n.title === "Hasil monitoring kondisi");
    expect(tautanKabar(kabar?.link, "INVESTOR")).toBe(`/penanam/investasi/${kebun.investmentId}`);
  });

  it("hanya tim monitoring yang mencatat; tim tidak melihat investasi atau area admin", () => {
    const b = buatBackend();
    for (const peran of [undefined, "FARMER", "BUYER"]) expect(b.tangani({ method: "GET", jalur: "/monitoring/schedule", token: masuk(b, peran) }).status).toBe(403);
    expect(b.tangani({ method: "POST", jalur: "/monitoring/inspections", token: masuk(b, "ADMIN"), body: {} }).status).toBe(403);
    const tim = masuk(b, "MONITOR");
    const id = jadwal(b, tim)[0].investmentId;
    for (const jalur of [`/investments/${id}`, `/investments/${id}/ledger`, "/admin/summary"]) expect(b.tangani({ method: "GET", jalur, token: tim }).status, jalur).toBe(403);
  });

  it("data tersimpan dari versi sebelum monitoring tetap dipakai", () => {
    const lama = buatBackend();
    lama.tangani({ method: "POST", jalur: "/auth/register", body: { name: "Akun Lama", email: "lama@contoh.test", phone: "0812", password: "sandilama1", role: "BUYER" } });
    const k = lama.ekspor() as unknown as { db: { users: { role: string }[]; inspections?: unknown } };
    k.db.users = k.db.users.filter((u) => u.role !== "MONITOR");
    delete k.db.inspections;
    const b = buatBackend({ keadaan: k as never });
    expect(b.tangani({ method: "POST", jalur: "/auth/login", body: { email: "lama@contoh.test", password: "sandilama1" } }).status).toBe(200);
    const j = jadwal(b, masuk(b, "MONITOR"));
    expect(j[0]).toMatchObject({ lastVisitOn: null, overdue: true });
  });
});
