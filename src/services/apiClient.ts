// NEXT_PUBLIC_API_URL tarayıcıdan erişilebilir olmalı (build-time'da inline edilir).
// Sunucu tarafında (Server Component/SSR) çalışırken bu adres konteynerin kendisine
// değil, backend'e ulaşmalı — bu yüzden yalnızca sunucuda okunan API_INTERNAL_URL
// (Docker ağındaki backend servis adı gibi) varsa onu tercih ediyoruz.
const API_URL =
  (typeof window === "undefined" ? process.env.API_INTERNAL_URL : undefined) ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:8080/api";
const TOKEN_COOKIE = "navigastro_token";
const TOKEN_MAX_AGE_SECONDS = 60 * 60 * 12; // 12 saat — backend JWT süresine yakın

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/**
 * Token cookie (document.cookie) üzerinden saklanır — sadece tarayıcıda çalışır.
 * Server Component'ler token'ı next/headers cookies() ile okur (bkz. apiServer.ts).
 */
export function getStoredToken(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${TOKEN_COOKIE}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export function setStoredToken(token: string): void {
  if (typeof document === "undefined") return;
  document.cookie = `${TOKEN_COOKIE}=${encodeURIComponent(token)}; path=/; max-age=${TOKEN_MAX_AGE_SECONDS}; samesite=lax`;
}

export function clearStoredToken(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${TOKEN_COOKIE}=; path=/; max-age=0`;
}

export { TOKEN_COOKIE };

/** Sunucu ve istemci tarafından paylaşılan çekirdek istek fonksiyonu — token dışarıdan verilir. */
export async function apiRequest<T>(path: string, token: string | null, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(`${API_URL}${path}`, { ...options, headers });

  if (!res.ok) {
    let message = res.statusText;
    try {
      const body = (await res.json()) as { message?: string };
      message = body.message ?? message;
    } catch {
      // JSON olmayan bir hata gövdesi — statusText ile devam edilir.
    }
    throw new ApiError(res.status, message);
  }

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** İstemci (Client Component) tarafında kullanılır — token'ı otomatik olarak cookie'den okur. */
export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  return apiRequest<T>(path, getStoredToken(), options);
}
