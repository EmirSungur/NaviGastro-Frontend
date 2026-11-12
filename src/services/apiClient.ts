// SSR sunucu tarafı Docker ağındaki backend'e (API_INTERNAL_URL) ulaşmalı, NEXT_PUBLIC_API_URL kendi konteynerine bakar.
const API_URL =
  (typeof window === "undefined" ? process.env.API_INTERNAL_URL : undefined) ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:8080/api";
const TOKEN_COOKIE = "navigastro_token";

/**
 * Backend hatası. code/params kullanıcıya gösterilecek metni kendi dilinde üretmek içindir
 * (bkz. apiErrorText); message backend'in Türkçe metnidir, yalnızca yedek olarak kullanılır.
 */
export class ApiError extends Error {
  status: number;
  code?: string;
  params?: Record<string, string | number>;

  constructor(status: number, message: string, code?: string, params?: Record<string, string | number>) {
    super(message);
    this.status = status;
    this.code = code;
    this.params = params;
  }
}

/** Token cookie üzerinden saklanır, sadece tarayıcıda çalışır — Server Component'ler apiServer.ts'i kullanır. */
export function getStoredToken(): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(?:^|; )${TOKEN_COOKIE}=([^;]*)`));
  return match ? decodeURIComponent(match[1]) : null;
}

/** Çerez süresini backend belirler (girişte dönen expiresInSeconds); frontend kendi süre sabiti tutmaz. */
export function setStoredToken(token: string, maxAgeSeconds: number): void {
  if (typeof document === "undefined") return;
  document.cookie = `${TOKEN_COOKIE}=${encodeURIComponent(token)}; path=/; max-age=${maxAgeSeconds}; samesite=lax`;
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

  if (!res.ok) throw await toApiError(res);

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

/** Hatalı yanıttan ApiError üretir (backend gövdesi: code + params; JSON değilse yalnızca durum metni). */
async function toApiError(res: Response): Promise<ApiError> {
  let message = res.statusText;
  let code: string | undefined;
  let params: Record<string, string | number> | undefined;
  try {
    const body = (await res.json()) as {
      message?: string;
      code?: string;
      params?: Record<string, string | number>;
    };
    message = body.message ?? message;
    code = body.code;
    params = body.params;
  } catch {
    // JSON olmayan bir hata gövdesi — statusText ile devam edilir.
  }
  return new ApiError(res.status, message, code, params);
}

/** İstemci (Client Component) tarafında kullanılır — token'ı otomatik olarak cookie'den okur. */
export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  return apiRequest<T>(path, getStoredToken(), options);
}

/** İkili (dosya) indirme: yetkili GET isteği, yanıtı Blob olarak döndürür. Hatalar ApiError olarak fırlatılır. */
export async function apiFetchBlob(path: string): Promise<Blob> {
  const token = getStoredToken();
  const headers = new Headers();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const res = await fetch(`${API_URL}${path}`, { headers });
  if (!res.ok) throw await toApiError(res);
  return res.blob();
}
