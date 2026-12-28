import { describe, expect, it } from "vitest";
import { buatBackend, VERSI_KEADAAN } from "@/tiruan/inti.mjs";

type Auth = { data: { accessToken: string; user: { role: string; demo?: boolean } } };

function masuk(b: ReturnType<typeof buatBackend>) {
  const r = b.tangani({ method: "POST", jalur: "/auth/login", body: { email: "demo@nandur.com", password: "user123" } });
  expect(r.status).toBe(200);
  return (r.body as Auth).data;
}

describe("backend contoh (dipakai mock kontrak dan demo statis)", () => {
  it("akun demo bisa masuk dan berganti peran", () => {
    const b = buatBackend();
    const a = masuk(b);
    expect(a.user.demo).toBe(true);
    const r = b.tangani({ method: "POST", jalur: "/demo/switch-role", token: a.accessToken, body: { role: "ADMIN" } });
    expect((r.body as Auth).data.user.role).toBe("ADMIN");
  });

  it("keadaan bertahan lewat ekspor JSON, termasuk sesi", () => {
    const b = buatBackend();
    const a = masuk(b);
    const ubah = b.tangani({ method: "PATCH", jalur: "/me", token: a.accessToken, body: { name: "Penanam Uji" } });
    expect(ubah.status).toBe(200);
    const salinan = JSON.parse(JSON.stringify(b.ekspor()));
    expect(salinan.versi).toBe(VERSI_KEADAAN);
    const b2 = buatBackend({ keadaan: salinan });
    const saya = b2.tangani({ method: "GET", jalur: "/me", token: a.accessToken });
    expect((saya.body as { data: { name: string } }).data.name).toBe("Penanam Uji");
  });

  it.each([null, undefined, {}, { versi: 999 }, { rusak: true }, "teks", 7, []])("simpanan rusak (%j) diganti data awal tanpa galat", (keadaan) => {
    const b = buatBackend({ keadaan: keadaan as never });
    const r = b.tangani({ method: "GET", jalur: "/packages" });
    expect(r.status).toBe(200);
    expect((r.body as { data: unknown[] }).data.length).toBeGreaterThan(0);
  });

  it("simpanan dari login contoh lama: login baru berlaku, data lain tetap", () => {
    const b = buatBackend();
    b.tangani({ method: "PATCH", jalur: "/me", token: masuk(b).accessToken, body: { name: "Penanam Uji" } });
    const lama = b.ekspor() as unknown as { db: { users: { email: string; password: string; demo: boolean }[] } };
    for (const u of lama.db.users) if (u.demo) u.password = "lama";
    lama.db.users.find((u) => u.email === "demo@nandur.com")!.email = "lama@contoh.test";
    const b2 = buatBackend({ keadaan: lama as never });
    expect(masuk(b2).user).toMatchObject({ role: "INVESTOR", name: "Penanam Uji" });
  });

  it("atur() mengembalikan data awal", () => {
    const b = buatBackend();
    const a = masuk(b);
    b.tangani({ method: "PATCH", jalur: "/me", token: a.accessToken, body: { name: "Penanam Uji" } });
    b.atur();
    expect(b.tangani({ method: "GET", jalur: "/me", token: a.accessToken }).status).toBe(401);
    expect(masuk(b).user).toMatchObject({ role: "INVESTOR" });
  });

  it("berkas PRIVATE tidak terbuka tanpa sesi yang berhak", () => {
    const b = buatBackend();
    const ktp = "00000000-0000-4000-8016-000000000001";
    expect(b.berkasPublik(ktp, null)).toBeNull();
    expect(b.berkasPublik(ktp, masuk(b).accessToken)).toBeNull();
    const admin = b.tangani({ method: "POST", jalur: "/auth/login", body: { email: "admin@nandur.test", password: "user123" } });
    expect(b.berkasPublik(ktp, (admin.body as Auth).data.accessToken)).not.toBeNull();
  });
});
