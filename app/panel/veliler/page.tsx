import { BosDurum } from "@/components/Kutu";
import { SayfaUstu } from "@/components/SayfaUstu";
import { VelilerPaneli } from "@/components/veli/VelilerPaneli";
import { kurumOturumuGerekli } from "@/lib/auth/guards";
import { prisma } from "@/lib/db";
import { tamSayi } from "@/lib/format";

export const metadata = { title: "Veliler" };

export default async function VelilerSayfasi() {
  const { kurum } = await kurumOturumuGerekli();

  const [ogrenciler, denemeler] = await Promise.all([
    prisma.student.findMany({
      where: { institutionId: kurum.id, aktif: true },
      orderBy: [{ sinif: "asc" }, { adSoyad: "asc" }],
      select: { id: true, adSoyad: true, sinif: true, veliTelefon: true },
    }),
    prisma.exam.findMany({
      where: { institutionId: kurum.id },
      orderBy: [{ tarih: "desc" }, { ad: "asc" }],
      select: { id: true, ad: true, tarih: true, sinavTuru: true },
    }),
  ]);

  const telefonlu = ogrenciler.filter((ogrenci) => ogrenci.veliTelefon).length;

  return (
    <div className="space-y-4">
      <SayfaUstu
        baslik="Veliler"
        meta={`${tamSayi(ogrenciler.length)} öğrenci · ${tamSayi(telefonlu)} telefon kayıtlı`}
      />

      {ogrenciler.length === 0 ? (
        <BosDurum
          baslik="Henüz öğrenci yok"
          aciklama="İlk deneme sonucunu yüklediğinizde öğrenciler oluşur. Sonra veli telefonlarını buraya yazın."
          baglantiYazisi="Deneme yükle"
          baglantiYolu="/panel/denemeler/yukle"
        />
      ) : (
        <VelilerPaneli ogrenciler={ogrenciler} denemeler={denemeler} />
      )}
    </div>
  );
}
