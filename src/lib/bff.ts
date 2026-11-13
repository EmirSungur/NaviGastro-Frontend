/** Oturum çerezinin adı: HttpOnly, yalnızca sunucuda (geçit rotası ve sunucu bileşenleri) okunur. */
export const SESSION_COOKIE = "navigastro_token";

/** Yol parçaları güvenli mi: boş, "." ve ".." parçalar ile "/" ya da "\" içerenler reddedilir. */
export function isSafePath(segments: string[]): boolean {
  return (
    segments.length > 0 &&
    segments.every((s) => s !== "" && s !== "." && s !== ".." && !/[\\/]/.test(s) && !s.includes("%2f") && !s.includes("%2F"))
  );
}

/**
 * CSRF koruması: değiştiren isteklerde (POST/PUT/DELETE/PATCH) tarayıcı isteği aynı siteden gelmiş olmalı.
 * Çerez SameSite=Lax olduğu için başka siteden gelen istekte zaten gönderilmez; bu ikinci katmandır.
 */
export function isSameSiteRequest(headers: Headers, method: string): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase())) return true;
  const site = headers.get("sec-fetch-site");
  if (site) return site === "same-origin" || site === "none";
  const origin = headers.get("origin");
  if (!origin) return true; // tarayıcı dışı istemci: çerezi de yok, zaten yetkisiz
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  try {
    return new URL(origin).host === host;
  } catch {
    return false;
  }
}

/** İstek HTTPS üzerinden mi geldi (ters vekil arkasında X-Forwarded-Proto'ya bakılır): çerez Secure olsun mu. */
export function isHttps(headers: Headers, protocol: string): boolean {
  return (headers.get("x-forwarded-proto") ?? protocol.replace(":", "")).split(",")[0].trim() === "https";
}
