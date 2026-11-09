"use client";

import { useMemo, useState } from "react";
import { veliTelefonKaydet, whatsappKuyruguHazirla, type WhatsappKuyrukOgesi } from "@/app/panel/veliler/actions";
import { kisaTarih, tamSayi } from "@/lib/format";
import { telefonHazirMi, telefonuGoster } from "@/lib/telefon";

type OgrenciSatir = {
  id: string;
  adSoyad: string;
  sinif: string | null;
  veliTelefon: string | null;
};

type DenemeSatir = {
  id: string;
  ad: string;
  tarih: Date | string;
  sinavTuru: string;
};

export function VelilerPaneli({
  ogrenciler: ilkOgrenciler,
  denemeler,
}: {
  ogrenciler: OgrenciSatir[];
  denemeler: DenemeSatir[];
}) {
  const [ogrenciler, setOgrenciler] = useState(ilkOgrenciler);
  const [sinif, setSinif] = useState("");
  const [examId, setExamId] = useState(denemeler[0]?.id ?? "");
  const [secilen, setSecilen] = useState<Set<string>>(new Set());
  const [telefonlar, setTelefonlar] = useState<Record<string, string>>(() =>
    Object.fromEntries(ilkOgrenciler.map((o) => [o.id, telefonuGoster(o.veliTelefon)])),
  );
  const [kayitMesaji, setKayitMesaji] = useState<Record<string, string>>({});
  const [kaydedilen, setKaydedilen] = useState<string | null>(null);
  const [bekliyor, setBekliyor] = useState(false);
  const [hata, setHata] = useState<string | null>(null);
  const [atlanan, setAtlanan] = useState<string[]>([]);
  const [kuyruk, setKuyruk] = useState<WhatsappKuyrukOgesi[] | null>(null);
  const [sira, setSira] = useState(0);

  const siniflar = useMemo(
    () =>
      [...new Set(ogrenciler.map((o) => o.sinif).filter((deger): deger is string => Boolean(deger)))].sort((a, b) =>
        a.localeCompare(b, "tr"),
      ),
    [ogrenciler],
  );

  const gorunen = ogrenciler.filter((o) => !sinif || o.sinif === sinif);
  const gonderilebilir = gorunen.filter((o) => telefonHazirMi(o.veliTelefon));
  const seciliSayisi = [...secilen].filter((id) => gonderilebilir.some((o) => o.id === id)).length;
  const aktifDeneme = denemeler.find((d) => d.id === examId) ?? null;
  const kalan = kuyruk ? kuyruk.length - sira : 0;
  const simdiki = kuyruk && sira < kuyruk.length ? kuyruk[sira] : null;

  function telefonuYaz(id: string, deger: string) {
    setTelefonlar((onceki) => ({ ...onceki, [id]: deger }));
  }

  async function telefonuKaydet(id: string) {
    setKaydedilen(id);
    setKayitMesaji((onceki) => ({ ...onceki, [id]: "" }));
    const sonuc = await veliTelefonKaydet(id, telefonlar[id] ?? "");
    setKaydedilen(null);
    if (sonuc.hata) {
      setKayitMesaji((onceki) => ({ ...onceki, [id]: sonuc.hata ?? "" }));
      return;
    }
    setOgrenciler((liste) =>
      liste.map((ogrenci) => (ogrenci.id === id ? { ...ogrenci, veliTelefon: sonuc.telefon } : ogrenci)),
    );
    setTelefonlar((onceki) => ({ ...onceki, [id]: telefonuGoster(sonuc.telefon) }));
    if (!sonuc.telefon) {
      setSecilen((onceki) => {
        const sonraki = new Set(onceki);
        sonraki.delete(id);
        return sonraki;
      });
    }
    setKayitMesaji((onceki) => ({ ...onceki, [id]: "Kaydedildi." }));
  }

  function tumunuSec(acik: boolean) {
    setSecilen((onceki) => {
      const sonraki = new Set(onceki);
      for (const ogrenci of gonderilebilir) {
        if (acik) sonraki.add(ogrenci.id);
        else sonraki.delete(ogrenci.id);
      }
      return sonraki;
    });
  }

  function sohbetAc(oge: WhatsappKuyrukOgesi) {
    const pencere = window.open(oge.url, "_blank");
    if (!pencere) window.location.href = oge.url;
  }

  async function kuyruguBaslat() {
    if (!examId) {
      setHata("Önce bir deneme seçin.");
      return;
    }
    const ids = [...secilen].filter((id) => gonderilebilir.some((o) => o.id === id));
    if (ids.length === 0) {
      setHata("Telefonu kayıtlı en az bir veli seçin.");
      return;
    }
    setBekliyor(true);
    setHata(null);
    setAtlanan([]);
    const sonuc = await whatsappKuyruguHazirla(examId, ids);
    setBekliyor(false);
    if ("hata" in sonuc) {
      setHata(sonuc.hata);
      setKuyruk(null);
      return;
    }
    setAtlanan(sonuc.atlanan);
    setKuyruk(sonuc.ogeler);
    setSira(0);
    sohbetAc(sonuc.ogeler[0]);
  }

  function sonrakiVeli() {
    if (!kuyruk) return;
    const sonrakiSira = sira + 1;
    if (sonrakiSira >= kuyruk.length) {
      setSira(kuyruk.length);
      return;
    }
    setSira(sonrakiSira);
    sohbetAc(kuyruk[sonrakiSira]);
  }

  return (
    <div className="space-y-4">
      <section className="panel">
        <header className="panel-baslik">
          <div>
            <h2 className="bolum-basligi">WhatsApp ile gönder</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Denemeyi ve velileri seçin. İlk sohbet açılır; WhatsApp’ta Gönder’e basın, sonra Sonraki veli.
            </p>
          </div>
        </header>
        <div className="flex flex-wrap items-end gap-3 px-4 py-3">
          <div className="min-w-64 flex-1">
            <label htmlFor="deneme" className="alan-etiketi">
              Deneme
            </label>
            <select
              id="deneme"
              className="alan"
              value={examId}
              onChange={(e) => {
                setExamId(e.target.value);
                setKuyruk(null);
              }}
              disabled={denemeler.length === 0}
            >
              {denemeler.length === 0 ? (
                <option value="">Henüz deneme yok</option>
              ) : (
                denemeler.map((deneme) => (
                  <option key={deneme.id} value={deneme.id}>
                    {deneme.sinavTuru} · {deneme.ad} · {kisaTarih(deneme.tarih)}
                  </option>
                ))
              )}
            </select>
          </div>
          <button
            type="button"
            className="btn btn-birincil"
            disabled={bekliyor || !examId || seciliSayisi === 0}
            onClick={() => void kuyruguBaslat()}
          >
            {bekliyor ? "Hazırlanıyor…" : `WhatsApp ile gönder (${tamSayi(seciliSayisi)})`}
          </button>
        </div>
        {hata ? (
          <p role="alert" className="mx-4 mb-3 uyari-serit border-rose-200 bg-rose-50 text-rose-700">
            {hata}
          </p>
        ) : null}
        {atlanan.length > 0 ? (
          <ul className="mx-4 mb-3 list-disc space-y-0.5 pl-5 text-[13px] text-amber-800">
            {atlanan.map((satir, index) => (
              <li key={`${index}-${satir}`}>{satir}</li>
            ))}
          </ul>
        ) : null}
        {kuyruk ? (
          <div className="mx-4 mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-3 text-[13.5px] text-emerald-950">
            {simdiki ? (
              <>
                <p>
                  Sıradaki: <span className="font-semibold">{simdiki.adSoyad}</span> · {simdiki.telefonGosterim}
                  {aktifDeneme ? ` · ${aktifDeneme.ad}` : ""}
                </p>
                <p className="mt-1 text-emerald-800">
                  WhatsApp’ta Gönder’e basın, sonra sonraki veliye geçin. {tamSayi(sira + 1)} /{" "}
                  {tamSayi(kuyruk.length)}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  <a href={simdiki.url} target="_blank" rel="noreferrer" className="btn btn-ikincil btn-kucuk">
                    Bu sohbeti tekrar aç
                  </a>
                  {kalan > 1 ? (
                    <button type="button" className="btn btn-birincil btn-kucuk" onClick={sonrakiVeli}>
                      Sonraki veli ({tamSayi(kalan - 1)} kaldı)
                    </button>
                  ) : (
                    <button type="button" className="btn btn-birincil btn-kucuk" onClick={sonrakiVeli}>
                      Bitir
                    </button>
                  )}
                </div>
              </>
            ) : (
              <p>Tüm sohbetler açıldı. WhatsApp’ta gönderilmeyen varsa listeden tekrar başlatın.</p>
            )}
          </div>
        ) : null}
      </section>

      <section className="panel">
        <header className="panel-baslik">
          <div>
            <h2 className="bolum-basligi">Veli telefonları</h2>
            <p className="mt-0.5 text-[13px] text-slate-500">
              Kayıtlı öğrencilerin velilerine cep numarası yazın. Numarası olmayanlar gönderime katılmaz.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select className="alan w-40" value={sinif} onChange={(e) => setSinif(e.target.value)} aria-label="Sınıf">
              <option value="">Tüm sınıflar</option>
              {siniflar.map((deger) => (
                <option key={deger} value={deger}>
                  {deger}
                </option>
              ))}
            </select>
            <button type="button" className="btn btn-ikincil btn-kucuk" onClick={() => tumunuSec(true)}>
              Görünenleri seç
            </button>
            <button type="button" className="btn btn-ikincil btn-kucuk" onClick={() => tumunuSec(false)}>
              Seçimi kaldır
            </button>
          </div>
        </header>
        <div className="overflow-x-auto">
          <table className="tablo">
            <thead>
              <tr>
                <th className="w-10"> </th>
                <th>Öğrenci</th>
                <th>Sınıf</th>
                <th>Veli telefonu</th>
                <th className="w-28"> </th>
              </tr>
            </thead>
            <tbody>
              {gorunen.map((ogrenci) => {
                const hazir = telefonHazirMi(ogrenci.veliTelefon);
                const mesaj = kayitMesaji[ogrenci.id];
                return (
                  <tr key={ogrenci.id}>
                    <td>
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-slate-900"
                        disabled={!hazir}
                        checked={hazir && secilen.has(ogrenci.id)}
                        onChange={(e) => {
                          setSecilen((onceki) => {
                            const sonraki = new Set(onceki);
                            if (e.target.checked) sonraki.add(ogrenci.id);
                            else sonraki.delete(ogrenci.id);
                            return sonraki;
                          });
                        }}
                        aria-label={`${ogrenci.adSoyad} velisini seç`}
                      />
                    </td>
                    <td className="font-medium text-slate-900">{ogrenci.adSoyad}</td>
                    <td className="text-slate-500">{ogrenci.sinif ?? "—"}</td>
                    <td>
                      <input
                        type="tel"
                        inputMode="tel"
                        className="alan max-w-56"
                        placeholder="05XX XXX XX XX"
                        value={telefonlar[ogrenci.id] ?? ""}
                        onChange={(e) => telefonuYaz(ogrenci.id, e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            void telefonuKaydet(ogrenci.id);
                          }
                        }}
                      />
                      {mesaj ? (
                        <p className={`mt-1 text-[12px] ${mesaj === "Kaydedildi." ? "text-emerald-700" : "text-rose-700"}`}>
                          {mesaj}
                        </p>
                      ) : !hazir ? (
                        <p className="mt-1 text-[12px] text-slate-400">Göndermek için kaydedin</p>
                      ) : null}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-ikincil btn-kucuk"
                        disabled={kaydedilen === ogrenci.id}
                        onClick={() => void telefonuKaydet(ogrenci.id)}
                      >
                        {kaydedilen === ogrenci.id ? "…" : "Kaydet"}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {gorunen.length === 0 ? (
          <p className="px-4 py-6 text-center text-[13.5px] text-slate-500">Bu süzgeçte öğrenci yok.</p>
        ) : null}
      </section>
    </div>
  );
}
