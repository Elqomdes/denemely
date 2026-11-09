import { dersSiraNo, kanonikDersAdi } from "@/lib/ders/kanonik";
import { resolveDersGrubu } from "@/lib/pdf/parseUtils";
import { SINAV_GRUP_SET } from "@/lib/sinav";

export type KazanimDurumu = "dogru" | "yanlis" | "bos";

export type VeliKazanimSatiri = {
  dersAdi: string;
  dersGrubu: string;
  kazanim: string;
  soru: number;
  dogru: number;
  yanlis: number;
  bos: number;
  durum: KazanimDurumu;
};

export type VeliKazanimListeleri = {
  dogru: VeliKazanimSatiri[];
  yanlis: VeliKazanimSatiri[];
  bos: VeliKazanimSatiri[];
};

function sirala(a: VeliKazanimSatiri, b: VeliKazanimSatiri) {
  return (
    dersSiraNo(a.dersAdi) - dersSiraNo(b.dersAdi) ||
    a.dersAdi.localeCompare(b.dersAdi, "tr") ||
    a.kazanim.localeCompare(b.kazanim, "tr")
  );
}

/** Bu denemenin kazanımlarını veli için doğru / yanlış / boş listelerine ayırır. */
export function kazanimlariDurumaAyir(
  satirlar: Array<{
    dersAdi: string;
    dersGrubu: string;
    kazanim: string;
    soru: number;
    dogru: number;
    yanlis: number;
  }>,
): VeliKazanimListeleri {
  const listeler: VeliKazanimListeleri = { dogru: [], yanlis: [], bos: [] };

  for (const satir of satirlar) {
    const dersAdi = kanonikDersAdi(satir.dersAdi);
    if (!dersAdi) continue;
    const dersGrubu = SINAV_GRUP_SET.has(satir.dersGrubu)
      ? satir.dersGrubu
      : resolveDersGrubu(dersAdi);
    const bos = Math.max(0, satir.soru - satir.dogru - satir.yanlis);
    const durum: KazanimDurumu =
      satir.yanlis > 0 ? "yanlis" : bos > 0 ? "bos" : satir.dogru > 0 ? "dogru" : "bos";
    listeler[durum].push({
      dersAdi,
      dersGrubu,
      kazanim: satir.kazanim,
      soru: satir.soru,
      dogru: satir.dogru,
      yanlis: satir.yanlis,
      bos,
      durum,
    });
  }

  listeler.dogru.sort(sirala);
  listeler.yanlis.sort(sirala);
  listeler.bos.sort(sirala);
  return listeler;
}
