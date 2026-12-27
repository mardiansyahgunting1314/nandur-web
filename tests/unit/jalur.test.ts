import { describe, expect, it } from "vitest";
import { keStatis } from "@/lib/jalur";

describe("keStatis: rute dinamis menjadi halaman tetap dengan id di query string", () => {
  it.each([
    ["/paket/abc", "/paket/detail?id=abc"],
    ["/pohon/sengon", "/pohon/detail?slug=sengon"],
    ["/pasar/l1", "/pasar/detail?id=l1"],
    ["/penanam/tanam/p1", "/penanam/tanam?paketId=p1"],
    ["/penanam/investasi/i1", "/penanam/investasi?id=i1"],
    ["/penanam/investasi/i1/bayar", "/penanam/investasi/bayar?id=i1"],
    ["/penanam/investasi/i1?baru=1", "/penanam/investasi?id=i1&baru=1"],
    ["/penanam/pohon/t1", "/penanam/pohon?id=t1"],
    ["/admin/petani/u1", "/admin/petani/detail?id=u1"],
    ["/paket/abc/", "/paket/detail?id=abc"],
    ["/paket/abc#peta", "/paket/detail?id=abc#peta"],
  ])("%s -> %s", (dari, ke) => {
    expect(keStatis(dari)).toBe(ke);
  });

  it.each(["/", "/paket", "/paket?zone=RENDAH", "/admin/petani", "/penanam", "/masuk?next=%2Fpenanam", "/pasar?q=sengon"])(
    "%s tidak diubah",
    (jalur) => {
      expect(keStatis(jalur)).toBe(jalur);
    },
  );

  it("halaman statis yang sudah dipetakan tidak dipetakan dua kali", () => {
    for (const j of ["/paket/detail?id=abc", "/pohon/detail?slug=x", "/pasar/detail?id=1", "/admin/petani/detail?id=u", "/penanam/investasi/bayar?id=i1", "/penanam/investasi?id=i1", "/penanam/tanam?paketId=p"]) {
      expect(keStatis(j)).toBe(j);
    }
  });
});
