"use server";

import { revalidatePath } from "next/cache";
import { kurumOturumuGerekli } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { net, tarih } from "@/lib/format";
import { telefonHazirMi, telefonuCoz, telefonuGoster, whatsappLinki } from "@/lib/telefon";

export type WhatsappKuyrukOgesi = {
  studentId: string;
  adSoyad: string;
  telefonGosterim: string;
  url: string;
};

export async function veliTelefonKaydet(
  studentId: string,
  hamTelefon: string,
): Promise<{ hata?: string; telefon: string | null }> {
  const { kurum } = await kurumOturumuGerekli();
  const cozum = telefonuCoz(hamTelefon);
  if (cozum.hata) return { hata: cozum.hata, telefon: null };

  const guncellenen = await prisma.student.updateMany({
    where: { id: studentId, institutionId: kurum.id },
    data: { veliTelefon: cozum.telefon },
  });
  if (guncellenen.count === 0) return { hata: "Öğrenci kaydı bulunamadı.", telefon: null };

  revalidatePath("/panel/veliler");
  revalidatePath(`/panel/ogrenciler/${studentId}`);
  return { telefon: cozum.telefon };
}

export async function whatsappKuyruguHazirla(
  examId: string,
  studentIds: string[],
): Promise<{ hata: string } | { ogeler: WhatsappKuyrukOgesi[]; atlanan: string[] }> {
  const { kurum } = await kurumOturumuGerekli();

  const benzersiz = [...new Set(studentIds.filter(Boolean))];
  if (benzersiz.length === 0) return { hata: "Gönderilecek veli seçilmedi." };

  const deneme = await prisma.exam.findFirst({
    where: { id: examId, institutionId: kurum.id },
    select: { id: true, ad: true, tarih: true, sinavTuru: true },
  });
  if (!deneme) return { hata: "Deneme bulunamadı." };

  const ogrenciler = await prisma.student.findMany({
    where: { id: { in: benzersiz }, institutionId: kurum.id, aktif: true },
    select: {
      id: true,
      adSoyad: true,
      veliTelefon: true,
      sonuclar: {
        where: { examId },
        select: { toplamNet: true },
        take: 1,
      },
    },
  });
  const harita = new Map(ogrenciler.map((ogrenci) => [ogrenci.id, ogrenci]));

  const ogeler: WhatsappKuyrukOgesi[] = [];
  const atlanan: string[] = [];

  for (const id of benzersiz) {
    const ogrenci = harita.get(id);
    if (!ogrenci) {
      atlanan.push("Kayıt bulunamayan bir öğrenci atlandı.");
      continue;
    }
    if (!telefonHazirMi(ogrenci.veliTelefon) || !ogrenci.veliTelefon) {
      atlanan.push(`${ogrenci.adSoyad}: telefon yok.`);
      continue;
    }
    const sonuc = ogrenci.sonuclar[0];
    if (!sonuc) {
      atlanan.push(`${ogrenci.adSoyad}: bu denemede sonuç yok.`);
      continue;
    }
    const text = `${ogrenci.adSoyad}\n${deneme.ad}\n${tarih(deneme.tarih)}\nNet: ${net(sonuc.toplamNet)}\nKarne ektedir.`;
    ogeler.push({
      studentId: ogrenci.id,
      adSoyad: ogrenci.adSoyad,
      telefonGosterim: telefonuGoster(ogrenci.veliTelefon),
      url: whatsappLinki(ogrenci.veliTelefon, text),
    });
  }

  if (ogeler.length === 0) {
    return { hata: atlanan[0] ?? "Gönderilecek veli kalmadı." };
  }

  return { ogeler, atlanan };
}
