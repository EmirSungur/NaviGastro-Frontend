// SSR sunucusu Docker ağındaki backend'e API_INTERNAL_URL ile ulaşır; NEXT_PUBLIC_API_URL kendi konteynerine bakar.
const API_URL =
  (typeof window === "undefined" ? process.env.API_INTERNAL_URL : undefined) ??
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:8080/api";

/** Backend hatası; code/params kullanıcının dilinde metin üretmek içindir (bkz. apiErrorText). */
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

export async function apiRequest<T>(
  path: string,
  token: string | null,
  options: RequestInit = {},
  base: string = API_URL,
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(`${base}${path}`, { ...options, headers });

  if (!res.ok) throw await toApiError(res);

  if (res.status === 204) return undefined as T;
  const text = await res.text();
  return (text ? JSON.parse(text) : undefined) as T;
}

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
    // JSON olmayan hata gövdesi: statusText ile devam.
  }
  return new ApiError(res.status, message, code, params);
}

/** Tarayıcıdan yetkili istek: /bff geçidi oturum çerezini (HttpOnly) okuyup backend'e token'ı ekler. */
export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  return apiRequest<T>(path, null, options, "/bff");
}

export async function apiFetchBlob(path: string): Promise<Blob> {
  const res = await fetch(`/bff${path}`);
  if (!res.ok) throw await toApiError(res);
  return res.blob();
}
