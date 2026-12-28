import { expect, it } from "vitest";
import { buatBackend } from "@/tiruan/inti.mjs";

type Jenis = { slug: string; elevationMin: number; elevationMax: number };
type B = ReturnType<typeof buatBackend>;
const isi = <T,>(r: { body?: unknown }) => (r.body as { data: T }).data;
const robusta = (b: B) => isi<Jenis[]>(b.tangani({ method: "GET", jalur: "/species" })).filter((s) => s.slug === "kopi-robusta");
const panduan = (b: B) => isi<unknown[]>(b.tangani({ method: "GET", jalur: "/care-items", query: { species: "kopi-robusta" } })).length;

it("kopi robusta ada di katalog, juga pada data yang tersimpan sebelum jenis ini ditambahkan", () => {
  const baru = buatBackend();
  expect(robusta(baru)).toMatchObject([{ elevationMin: 200, elevationMax: 1000 }]);
  expect(panduan(baru)).toBe(3);

  const k = buatBackend().ekspor() as unknown as { db: { species: Jenis[]; careItems: { speciesSlugs: string[] }[] } };
  k.db.species = k.db.species.filter((s) => s.slug !== "kopi-robusta");
  for (const c of k.db.careItems) c.speciesSlugs = c.speciesSlugs.filter((s) => s !== "kopi-robusta");
  const lama = buatBackend({ keadaan: k as never });
  expect(robusta(lama)).toHaveLength(1);
  expect(panduan(lama)).toBe(3);
  const lagi = buatBackend({ keadaan: lama.ekspor() });
  expect(robusta(lagi)).toHaveLength(1);
  expect(panduan(lagi)).toBe(3);
});

it("biaya pengelolaan 7,5% dari biaya pohon dan perawatan", () => {
  const b = buatBackend();
  const token = isi<{ accessToken: string }>(b.tangani({ method: "POST", jalur: "/auth/login", body: { email: "demo@nandur.com", password: "user123" } })).accessToken;
  const p = isi<{ id: string; spacingOptions: string[]; minTrees: number }[]>(b.tangani({ method: "GET", jalur: "/packages", query: { status: "OPEN" } }))[0];
  const q = isi<{ subtotal: number; managementFee: number; total: number }>(b.tangani({ method: "POST", jalur: "/investments/quote", token, body: { packageId: p.id, treeCount: p.minTrees, spacing: p.spacingOptions[0], fertilizerPlan: "STANDAR", carePlan: "DASAR", harvestMethod: "SEKALIGUS" } }));
  expect(q.managementFee).toBe(Math.round((q.subtotal * 75) / 1000));
  expect(q.total).toBe(q.subtotal + q.managementFee);
});
