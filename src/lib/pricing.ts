import type { Product } from "@/lib/types";

/** Zamanlı fiyatlar restoranın yerel saatine göre değerlendirilir (şimdilik tüm restoranlar Türkiye saatinde). */
const TIME_ZONE = "Europe/Istanbul";

/** "SS:DD" -> gün başından itibaren dakika. */
function minutes(value: string): number {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
}

function minutesOfDay(now: Date): number {
  const parts = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: TIME_ZONE }).formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return get("hour") * 60 + get("minute");
}

/** Zamanlı fiyat şu an geçerli mi? Bitiş saati dahil değildir; gece yarısını aşan aralıklar (22:00-02:00) desteklenir. */
export function isTimedPriceActive(p: Pick<Product, "timedPrice" | "timedStart" | "timedEnd">, now: Date): boolean {
  if (p.timedPrice == null || !p.timedStart || !p.timedEnd) return false;
  const start = minutes(p.timedStart);
  const end = minutes(p.timedEnd);
  const current = minutesOfDay(now);
  return start < end ? current >= start && current < end : current >= start || current < end;
}

/**
 * Müşteri menüsü için ürünü hazırlar: zamanlı fiyat geçerliyse indirimli fiyat gibi gösterilir
 * (eski fiyat üstü çizili), böylece kartlar ve ayrıntı penceresi ayrıca değişmez.
 */
export function withActivePrice(p: Product, now: Date): Product {
  return isTimedPriceActive(p, now) ? { ...p, discountPrice: p.timedPrice } : p;
}
