import { describe, expect, it } from "vitest";
import { buatBackend, ringkasPerangkat } from "@/tiruan/inti.mjs";

type B = ReturnType<typeof buatBackend>;
type Auth = { accessToken: string; refreshToken: string; user: { id: string } };
type Sesi = { id: string; device: string; current: boolean };
const UA_MAC = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36";
const UA_HP = "NANDUR/0.2 (Android 14)";
const data = <T>(r: ReturnType<B["tangani"]>) => (r.body as { data: T }).data;
const kode = (r: ReturnType<B["tangani"]>) => (r.body as { error: { code: string } }).error.code;

function daftar(b: B, agen = UA_MAC) {
  const r = b.tangani({ method: "POST", jalur: "/auth/register", agen, body: { name: "Pengguna Uji", email: "uji@contoh.test", phone: "081200000099", password: "sandi-lama-1", role: "BUYER" } });
  expect(r.status).toBe(201);
  return data<Auth>(r);
}
const masuk = (b: B, agen: string, email = "uji@contoh.test", password = "sandi-lama-1") => data<Auth>(b.tangani({ method: "POST", jalur: "/auth/login", agen, body: { email, password } }));

describe("profil", () => {
  it("meringkas perangkat dari User-Agent", () => {
    expect(ringkasPerangkat(UA_MAC)).toBe("Chrome di macOS");
    expect(ringkasPerangkat(UA_HP)).toBe("Aplikasi NANDUR di Android");
    expect(ringkasPerangkat(undefined)).toBe("Peramban");
  });

  it("alamat dan foto profil: pasang, tolak unggahan yang tidak sah, hapus dengan null", () => {
    const b = buatBackend();
    const a = daftar(b);
    const token = a.accessToken;
    const awal = data<Record<string, unknown>>(b.tangani({ method: "GET", jalur: "/me", token }));
    expect(awal).toMatchObject({ avatarUrl: null, address: null, isDemo: false });
    const png = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));
    const unggah = (visibility: string) => data<{ id: string }>(b.tangani({ method: "POST", jalur: "/uploads", token, berkas: { bytes: png, nama: "foto.png", visibility } })).id;
    const privat = unggah("PRIVATE");
    expect(b.tangani({ method: "PATCH", jalur: "/me", token, body: { avatarUploadId: privat } }).status).toBe(400);
    const publik = unggah("PUBLIC");
    const r = data<{ avatarUrl: string; address: string; name: string }>(b.tangani({ method: "PATCH", jalur: "/me", token, body: { avatarUploadId: publik, address: " Jl. Contoh 5 " } }));
    expect(r.avatarUrl).toContain(publik);
    expect(r.address).toBe("Jl. Contoh 5");
    expect(r.name).toBe("Pengguna Uji");
    const hapus = data<{ avatarUrl: null; address: null }>(b.tangani({ method: "PATCH", jalur: "/me", token, body: { avatarUploadId: null, address: "" } }));
    expect(hapus).toMatchObject({ avatarUrl: null, address: null });
  });

  it("perangkat yang masuk: sesi ini pertama, keluarkan satu, keluarkan yang lain, token yang dicabut langsung 401", () => {
    const b = buatBackend();
    const a = daftar(b);
    const hp = masuk(b, UA_HP);
    const ketiga = masuk(b, UA_MAC);
    const daftarSesi = () => data<Sesi[]>(b.tangani({ method: "GET", jalur: "/me/sessions", token: a.accessToken }));
    let s = daftarSesi();
    expect(s).toHaveLength(3);
    expect(s[0]).toMatchObject({ current: true, device: "Chrome di macOS" });
    const sesiHp = s.find((x) => x.device === "Aplikasi NANDUR di Android") as Sesi;
    expect(b.tangani({ method: "DELETE", jalur: `/me/sessions/${sesiHp.id}`, token: a.accessToken }).status).toBe(204);
    expect(b.tangani({ method: "GET", jalur: "/me", token: hp.accessToken }).status).toBe(401);
    expect(b.tangani({ method: "DELETE", jalur: `/me/sessions/${sesiHp.id}`, token: a.accessToken }).status).toBe(404);
    expect(b.tangani({ method: "POST", jalur: "/me/sessions/revoke-others", token: a.accessToken }).status).toBe(204);
    expect(b.tangani({ method: "GET", jalur: "/me", token: ketiga.accessToken }).status).toBe(401);
    s = daftarSesi();
    expect(s).toHaveLength(1);
    expect(s[0].current).toBe(true);
  });

  it("akun bersama hanya melihat sesi ini dan tidak bisa mengeluarkan yang lain", () => {
    const b = buatBackend();
    const satu = masuk(b, UA_MAC, "demo@nandor.com", "password123");
    masuk(b, UA_HP, "demo@nandor.com", "password123");
    const s = data<Sesi[]>(b.tangani({ method: "GET", jalur: "/me/sessions", token: satu.accessToken }));
    expect(s).toHaveLength(1);
    expect(s[0].current).toBe(true);
    const r = b.tangani({ method: "POST", jalur: "/me/sessions/revoke-others", token: satu.accessToken });
    expect(r.status).toBe(409);
    expect(kode(r)).toBe("DEMO_ACCOUNT");
  });

  it("preferensi notifikasi: bawaan menyala, ubah sebagian, tolak yang bukan boolean", () => {
    const b = buatBackend();
    const token = daftar(b).accessToken;
    expect(data(b.tangani({ method: "GET", jalur: "/me/preferences", token }))).toEqual({ reports: true, funds: true, market: true });
    expect(data(b.tangani({ method: "PATCH", jalur: "/me/preferences", token, body: { market: false } }))).toEqual({ reports: true, funds: true, market: false });
    expect(b.tangani({ method: "PATCH", jalur: "/me/preferences", token, body: { funds: "ya" } }).status).toBe(400);
    const pulih = buatBackend({ keadaan: JSON.parse(JSON.stringify(b.ekspor())) });
    expect(data(pulih.tangani({ method: "GET", jalur: "/me/preferences", token }))).toEqual({ reports: true, funds: true, market: false });
  });

  it.each([true, false])("saklar dana %s menentukan apakah kabar pembayaran dibuat", (funds) => {
    const b = buatBackend();
    const token = masuk(b, UA_MAC, "demo@nandor.com", "password123").accessToken;
    const kabar = () => data<{ title: string }[]>(b.tangani({ method: "GET", jalur: "/notifications?pageSize=100", token })).filter((n) => n.title === "Pembayaran diterima").length;
    b.tangani({ method: "PATCH", jalur: "/me/preferences", token, body: { funds } });
    const sebelum = kabar();
    const tertunda = data<{ id: string; status: string }[]>(b.tangani({ method: "GET", jalur: "/investments?pageSize=100", token })).find((i) => i.status === "PENDING_PAYMENT")!;
    expect(b.tangani({ method: "POST", jalur: `/investments/${tertunda.id}/pay-simulated`, token, body: {} }).status).toBe(200);
    expect(kabar() - sebelum).toBe(funds ? 1 : 0);
  });
});
