import { randomBytes } from "node:crypto";
import { grupSiraNo } from "@/lib/analiz";
import { prisma } from "@/lib/db";
import { tekDenemeDersleri } from "@/lib/ders/kanonik";
import { parseSinavTuru } from "@/lib/sinav";
import { kazanimlariDurumaAyir } from "@/lib/veli/kazanimDurumu";

export type VeliNetNoktasi = {
  examId: string;
  ad: string;
  tarih: Date;
  toplamNet: number;
  buDeneme: boolean;
};

type KarneKaydi = {
  studentId: string;
  examId: string;
  institutionId: string;
  student: {
    adSoyad: string;
    sinif: string | null;
    ogrenciNo: string | null;
    aktif: boolean;
    institutionId: string;
  };
  exam: {
    ad: string;
    tarih: Date;
    sinavTuru: string;
    institutionId: string;
    institution: { ad: string; aktif: boolean };
  };
};

export async function veliKarnesiOlustur(kurumId: string, studentId: string, examId: string) {
  const sonuc = await prisma.examResult.findFirst({
    where: {
      studentId,
      examId,
      student: { institutionId: kurumId },
      exam: { institutionId: kurumId },
    },
    select: { id: true },
  });
  if (!sonuc) return null;

  const mevcut = await prisma.veliKarne.findUnique({
    where: { studentId_examId: { studentId, examId } },
    select: { token: true },
  });
  if (mevcut) return mevcut.token;

  const kayit = await prisma.veliKarne.create({
    data: {
      token: randomBytes(24).toString("base64url"),
      institutionId: kurumId,
      studentId,
      examId,
    },
    select: { token: true },
  });
  return kayit.token;
}

async function karneGovdesiniKur(kayit: KarneKaydi) {
  const [sonuc, gecmis] = await Promise.all([
    prisma.examResult.findUnique({
      where: { examId_studentId: { examId: kayit.examId, studentId: kayit.studentId } },
      select: {
        puan: true,
        yuzdelikDilim: true,
        toplamDogru: true,
        toplamYanlis: true,
        toplamBos: true,
        toplamNet: true,
        genelSira: true,
        dersler: {
          select: {
            dersAdi: true,
            dersGrubu: true,
            isGrup: true,
            soru: true,
            dogru: true,
            yanlis: true,
            bos: true,
            net: true,
            basariYuzde: true,
            sinifOrt: true,
            kurumOrt: true,
          },
        },
        kazanimlar: {
          select: {
            dersAdi: true,
            dersGrubu: true,
            kazanim: true,
            soru: true,
            dogru: true,
            yanlis: true,
          },
        },
      },
    }),
    prisma.examResult.findMany({
      where: {
        studentId: kayit.studentId,
        exam: { institutionId: kayit.institutionId },
      },
      orderBy: { exam: { tarih: "asc" } },
      select: {
        examId: true,
        toplamNet: true,
        exam: { select: { ad: true, tarih: true, sinavTuru: true } },
      },
    }),
  ]);
  if (!sonuc) return null;

  const gruplar = sonuc.dersler
    .filter((ders) => ders.isGrup)
    .sort((a, b) => grupSiraNo(a.dersGrubu) - grupSiraNo(b.dersGrubu));
  const dersler = tekDenemeDersleri(sonuc.dersler);

  const tyt: VeliNetNoktasi[] = [];
  const ayt: VeliNetNoktasi[] = [];
  for (const satir of gecmis) {
    const oge: VeliNetNoktasi = {
      examId: satir.examId,
      ad: satir.exam.ad,
      tarih: satir.exam.tarih,
      toplamNet: satir.toplamNet,
      buDeneme: satir.examId === kayit.examId,
    };
    if (parseSinavTuru(satir.exam.sinavTuru) === "AYT") ayt.push(oge);
    else tyt.push(oge);
  }

  return {
    kurumAd: kayit.exam.institution.ad,
    ogrenci: kayit.student,
    sinav: {
      id: kayit.examId,
      ad: kayit.exam.ad,
      tarih: kayit.exam.tarih,
      sinavTuru: kayit.exam.sinavTuru,
    },
    sonuc,
    gruplar,
    dersler,
    kazanimlar: kazanimlariDurumaAyir(sonuc.kazanimlar),
    netGecmisi: { tyt, ayt },
  };
}

export async function veliKarnesiOku(token: string) {
  const kayit = await prisma.veliKarne.findUnique({
    where: { token },
    select: {
      studentId: true,
      examId: true,
      institutionId: true,
      student: {
        select: { adSoyad: true, sinif: true, ogrenciNo: true, aktif: true, institutionId: true },
      },
      exam: {
        select: {
          ad: true,
          tarih: true,
          sinavTuru: true,
          institutionId: true,
          institution: { select: { ad: true, aktif: true } },
        },
      },
    },
  });

  if (!kayit || !kayit.student.aktif || !kayit.exam.institution.aktif) return null;
  if (
    kayit.student.institutionId !== kayit.institutionId ||
    kayit.exam.institutionId !== kayit.institutionId
  ) {
    return null;
  }

  return karneGovdesiniKur(kayit);
}
