import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { NetGelisimCizgisi } from "@/components/grafikler/NetGelisimCizgisi";
import { DaireGrafik } from "@/components/grafikler/istemci";
import { GRAFIK_RENKLERI } from "@/components/grafikler/renkler";
import { Kart } from "@/components/Kutu";
import { HedeflyImza, Logo } from "@/components/Marka";
import { VeliKarnesiBaski } from "@/components/veli/VeliKarnesiBaski";
import { YazdirButonu } from "@/components/YazdirButonu";
import { grupKisaAdi } from "@/lib/analiz";
import { basariArkaPlani, net, puan, tamSayi, tarih, yuzde } from "@/lib/format";
import { veliKarnesiOku } from "@/lib/veli/karne";
import type { VeliKazanimSatiri } from "@/lib/veli/kazanimDurumu";

export const metadata: Metadata = {
  title: "Veli karnesi",
  robots: { index: false, follow: false },
};

const BOLUM_RENKLERI: Record<string, string> = {
  "TYT Türkçe": GRAFIK_RENKLERI.marka,
  "TYT Sosyal": GRAFIK_RENKLERI.turkuaz,
  "TYT Matematik": GRAFIK_RENKLERI.turuncu,
  "TYT Fen": GRAFIK_RENKLERI.mor,
};

export default async function VeliKarneSayfasi({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const karne = await veliKarnesiOku(token);
  if (!karne) notFound();

  const { ogrenci, sinav, sonuc, gruplar, dersler, kazanimlar, netGecmisi, kurumAd } = karne;
  const cevapDilimleri = [
    { ad: "Doğru", deger: sonuc.toplamDogru, renk: GRAFIK_RENKLERI.yesil },
    { ad: "Yanlış", deger: sonuc.toplamYanlis, renk: GRAFIK_RENKLERI.kirmizi },
    { ad: "Boş", deger: sonuc.toplamBos, renk: GRAFIK_RENKLERI.gri },
  ];
  const bolumDilimleri = gruplar.map((grup) => ({
    ad: grupKisaAdi(grup.dersGrubu),
    deger: grup.dogru,
    renk: BOLUM_RENKLERI[grup.dersGrubu] ?? GRAFIK_RENKLERI.gri,
    not: `net ${net(grup.net)}`,
  }));
  const kazanimVar =
    kazanimlar.dogru.length + kazanimlar.yanlis.length + kazanimlar.bos.length > 0;

  return (
    <div className="min-h-screen bg-zemin">
      <header className="yazdirma-gizle border-b border-cerceve bg-white">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 px-4 py-4">
          <Logo boyut="sm" />
          <YazdirButonu yazi="Yazdır" dosyaAdi={`${ogrenci.adSoyad} ${sinav.ad}`} />
        </div>
      </header>

      <main className="yazdirma-gizle mx-auto max-w-3xl space-y-4 px-4 py-6">
        <div>
          <p className="text-[12px] font-medium uppercase tracking-wide text-slate-500">{kurumAd}</p>
          <h1 className="mt-1 text-[22px] font-semibold text-slate-950">{ogrenci.adSoyad}</h1>
          <p className="mt-1 text-[13.5px] text-slate-600">
            {[ogrenci.sinif, sinav.sinavTuru].filter(Boolean).join(" · ")}
          </p>
        </div>

        <section className="border border-cerceve bg-yuzey px-4 py-3">
          <h2 className="text-[15px] font-semibold text-slate-900">{sinav.ad}</h2>
          <p className="text-[13px] text-slate-500">{tarih(sinav.tarih)}</p>
          <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Olcut etiket="Net" deger={net(sonuc.toplamNet)} />
            <Olcut etiket="Puan" deger={puan(sonuc.puan)} />
            <Olcut
              etiket="Doğru / Yanlış / Boş"
              deger={`${tamSayi(sonuc.toplamDogru)} / ${tamSayi(sonuc.toplamYanlis)} / ${tamSayi(sonuc.toplamBos)}`}
            />
            <Olcut
              etiket={sonuc.yuzdelikDilim !== null ? "Yüzdelik dilim" : "Genel sıra"}
              deger={
                sonuc.yuzdelikDilim !== null
                  ? yuzde(sonuc.yuzdelikDilim)
                  : sonuc.genelSira
                    ? tamSayi(sonuc.genelSira)
                    : "—"
              }
            />
          </dl>
        </section>

        <Kart baslik="TYT netleri" aciklama="Önceki denemeler. Koyu nokta bu karnedeki deneme.">
          <NetGelisimCizgisi
            denemeler={netGecmisi.tyt}
            bosYazi="Henüz TYT denemesi yok."
          />
        </Kart>
        <Kart baslik="AYT netleri" aciklama="Önceki denemeler. Koyu nokta bu karnedeki deneme.">
          <NetGelisimCizgisi
            denemeler={netGecmisi.ayt}
            bosYazi="Henüz AYT denemesi yok."
          />
        </Kart>

        <div className="grid gap-4 lg:grid-cols-2">
          <Kart baslik="Cevap dağılımı">
            <DaireGrafik dilimler={cevapDilimleri} orta={net(sonuc.toplamNet)} ortaAlt="net" />
          </Kart>
          <Kart baslik="Bölüm payı">
            <DaireGrafik dilimler={bolumDilimleri} orta={tamSayi(sonuc.toplamDogru)} ortaAlt="doğru" />
          </Kart>
        </div>

        {gruplar.length > 0 ? (
          <Kart baslik="Bölümler">
            <SonucTablosu
              satirlar={gruplar.map((grup) => ({
                ad: grupKisaAdi(grup.dersGrubu),
                soru: grup.soru,
                dogru: grup.dogru,
                yanlis: grup.yanlis,
                bos: grup.bos,
                netDeger: grup.net,
                basari: grup.basariYuzde,
              }))}
            />
          </Kart>
        ) : null}

        <Kart baslik="Dersler">
          <SonucTablosu
            satirlar={dersler.map((ders) => ({
              ad: ders.dersAdi,
              alt: grupKisaAdi(ders.dersGrubu),
              soru: ders.soru,
              dogru: ders.dogru,
              yanlis: ders.yanlis,
              bos: ders.bos,
              netDeger: ders.net,
              basari: ders.basariYuzde,
              sinif: ders.sinifOrt,
              kurum: ders.kurumOrt,
            }))}
            ortalama
          />
        </Kart>

        {kazanimVar ? (
          <div className="grid gap-4 sm:grid-cols-3">
            <KazanimKolonu
              baslik="Doğru"
              aciklama="Bu denemede tüm soruları doğru."
              satirlar={kazanimlar.dogru}
              bosYazi="Tam doğru kazanım yok."
              renk="emerald"
            />
            <KazanimKolonu
              baslik="Yanlış"
              aciklama="En az bir soruyu yanlış işaretledi."
              satirlar={kazanimlar.yanlis}
              bosYazi="Yanlış kazanım yok."
              renk="rose"
            />
            <KazanimKolonu
              baslik="Boş"
              aciklama="Yanlışı yok, boş bıraktığı soru var."
              satirlar={kazanimlar.bos}
              bosYazi="Boş kazanım yok."
              renk="sky"
            />
          </div>
        ) : null}

        <p className="text-[13px] leading-relaxed text-slate-500">
          Bu sayfa yalnızca {ogrenci.adSoyad} adlı öğrencinin sonuçlarını gösterir. Grafikte aynı
          öğrencinin önceki TYT ve AYT netleri de vardır; başka öğrencinin bilgisi bu bağlantıda
          yoktur.
        </p>
        <HedeflyImza />
      </main>

      <VeliKarnesiBaski
        kurumAd={kurumAd}
        ogrenci={ogrenci}
        sinav={sinav}
        sonuc={sonuc}
        gruplar={gruplar}
        dersler={dersler}
        kazanimlar={kazanimlar}
        netGecmisi={netGecmisi}
      />
    </div>
  );
}

function kazanimOzeti(satir: VeliKazanimSatiri) {
  if (satir.durum === "yanlis") {
    const parcalar = [`${tamSayi(satir.dogru)}D`, `${tamSayi(satir.yanlis)}Y`];
    if (satir.bos > 0) parcalar.push(`${tamSayi(satir.bos)}B`);
    return parcalar.join(" / ");
  }
  if (satir.durum === "bos") {
    return satir.dogru > 0
      ? `${tamSayi(satir.dogru)}D · ${tamSayi(satir.bos)} boş`
      : `${tamSayi(satir.bos)} boş`;
  }
  return null;
}

function KazanimKolonu({
  baslik,
  aciklama,
  satirlar,
  bosYazi,
  renk,
}: {
  baslik: string;
  aciklama: string;
  satirlar: VeliKazanimSatiri[];
  bosYazi: string;
  renk: "emerald" | "rose" | "sky";
}) {
  const kutu = {
    emerald: "border-emerald-200 bg-emerald-50",
    rose: "border-rose-200 bg-rose-50",
    sky: "border-sky-200 bg-sky-50",
  }[renk];

  return (
    <Kart baslik={baslik} aciklama={aciklama} className={kutu}>
      {satirlar.length === 0 ? (
        <p className="text-[13px] text-slate-600">{bosYazi}</p>
      ) : (
        <ul className="divide-y divide-black/5">
          {satirlar.map((satir) => {
            const ozet = kazanimOzeti(satir);
            return (
              <li key={`${satir.dersGrubu}-${satir.dersAdi}-${satir.kazanim}`} className="py-1.5">
                <p className="text-[13.5px] font-medium text-slate-950">{satir.kazanim}</p>
                <p className="mt-0.5 text-[12px] text-slate-500">
                  {satir.dersAdi}
                  {ozet ? <span className="tabular"> · {ozet}</span> : null}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </Kart>
  );
}

function Olcut({ etiket, deger }: { etiket: string; deger: string }) {
  return (
    <div>
      <dt className="text-[12px] text-slate-500">{etiket}</dt>
      <dd className="tabular mt-0.5 text-[15px] font-semibold text-slate-900">{deger}</dd>
    </div>
  );
}

function SonucTablosu({
  satirlar,
  ortalama = false,
}: {
  satirlar: Array<{
    ad: string;
    alt?: string;
    soru: number;
    dogru: number;
    yanlis: number;
    bos: number;
    netDeger: number;
    basari: number | null;
    sinif?: number | null;
    kurum?: number | null;
  }>;
  ortalama?: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="tablo">
        <thead>
          <tr>
            <th>Ders</th>
            <th className="sayi">D</th>
            <th className="sayi">Y</th>
            <th className="sayi">B</th>
            <th className="sayi">Net</th>
            <th className="sayi">Başarı</th>
            {ortalama ? (
              <>
                <th className="sayi">Sınıf</th>
                <th className="sayi">Kurum</th>
              </>
            ) : null}
          </tr>
        </thead>
        <tbody>
          {satirlar.map((satir) => (
            <tr key={`${satir.alt ?? ""}-${satir.ad}`}>
              <td>
                <span className="font-medium text-slate-800">{satir.ad}</span>
                {satir.alt && satir.alt !== satir.ad ? (
                  <span className="ml-2 text-[12px] text-slate-400">{satir.alt}</span>
                ) : null}
              </td>
              <td className="sayi text-emerald-700">{tamSayi(satir.dogru)}</td>
              <td className="sayi text-rose-700">{tamSayi(satir.yanlis)}</td>
              <td className="sayi text-slate-500">{tamSayi(satir.bos)}</td>
              <td className="sayi font-semibold text-slate-900">{net(satir.netDeger)}</td>
              <td className="sayi">
                <span className={`tabular border px-1.5 py-px text-[13px] ${basariArkaPlani(satir.basari)}`}>
                  {yuzde(satir.basari)}
                </span>
              </td>
              {ortalama ? (
                <>
                  <td className="sayi text-slate-500">{net(satir.sinif)}</td>
                  <td className="sayi text-slate-500">{net(satir.kurum)}</td>
                </>
              ) : null}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
