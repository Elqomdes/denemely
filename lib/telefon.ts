/** Ham metinden yalnızca rakamlar. */
export function telefonRakamlari(ham: string): string {
  return ham.replace(/\D/g, "");
}

/**
 * TR cep: 05XX… / 5XX… / 905XX…
 * Saklanan biçim 10 hane, 5 ile başlar. Boş metin null döner.
 */
export function telefonuCoz(ham: string): { telefon: string | null; hata?: string } {
  const girilen = ham.trim();
  if (!girilen) return { telefon: null };

  let rakam = telefonRakamlari(girilen);
  if (rakam.startsWith("90") && rakam.length >= 12) rakam = rakam.slice(2);
  if (rakam.startsWith("0")) rakam = rakam.slice(1);

  if (rakam.length === 10 && rakam.startsWith("5")) return { telefon: rakam };
  return { telefon: null, hata: "Cep telefonu 05XX XXX XX XX biçiminde olmalı." };
}

/** 05XX XXX XX XX */
export function telefonuGoster(sakli: string | null | undefined): string {
  if (!sakli) return "";
  const onlu = sakli.length === 10 ? `0${sakli}` : sakli.startsWith("0") ? sakli : `0${sakli}`;
  if (onlu.length !== 11) return sakli;
  return `${onlu.slice(0, 4)} ${onlu.slice(4, 7)} ${onlu.slice(7, 9)} ${onlu.slice(9)}`;
}

export function telefonHazirMi(sakli: string | null | undefined): boolean {
  return Boolean(sakli && sakli.length === 10 && sakli.startsWith("5"));
}

export function whatsappE164(sakli: string): string {
  return sakli.startsWith("90") ? sakli : `90${sakli}`;
}

export function whatsappLinki(sakli: string, mesaj: string): string {
  return `https://wa.me/${whatsappE164(sakli)}?text=${encodeURIComponent(mesaj)}`;
}
