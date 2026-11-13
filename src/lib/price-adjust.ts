/** Fiyata yüzde değişim uygular (+10 zam, -5 indirim); kuruşa yuvarlar, sonuç negatif olmaz. */
export function adjustPrice(value: number, percent: number): number {
  return Math.round(Math.max(0, value * (1 + percent / 100)) * 100) / 100;
}
