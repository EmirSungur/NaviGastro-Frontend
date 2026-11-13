/** Yalnızca geçerli bir alan adı taşıyan http(s) adreslerini kabul eder (bozuk/yarım bağlantılar menüde gösterilmez). */
export function isValidHttpUrl(value?: string | null): value is string {
  if (!value) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return false;
    const host = url.hostname;
    if (!/^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(host)) return false;
    return !/^[0-9]+$/.test(host.split(".").pop()!);
  } catch {
    return false;
  }
}
