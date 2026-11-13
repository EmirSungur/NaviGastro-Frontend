import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, isHttps, isSafePath, isSameSiteRequest } from "@/lib/bff";

const API_BASE = process.env.API_INTERNAL_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api";
const PASS_HEADERS = ["content-type", "content-disposition", "cache-control"];

type Context = { params: Promise<{ path: string[] }> };

function clearCookie(response: NextResponse): void {
  response.cookies.set({ name: SESSION_COOKIE, value: "", path: "/", maxAge: 0 });
}

/** Giriş: token'ı yanıttan alıp HttpOnly çereze yazar, tarayıcıya token'sız döner (JavaScript hiçbir zaman görmez). */
async function finishLogin(upstream: Response, request: NextRequest): Promise<NextResponse> {
  const data = (await upstream.json()) as { token?: string; expiresInSeconds?: number } & Record<string, unknown>;
  const { token, ...rest } = data;
  const response = NextResponse.json(rest, { status: upstream.status });
  if (token) {
    response.cookies.set({
      name: SESSION_COOKIE,
      value: token,
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps(request.headers, request.nextUrl.protocol),
      path: "/",
      maxAge: typeof data.expiresInSeconds === "number" ? data.expiresInSeconds : undefined,
    });
  }
  return response;
}

/**
 * Tarayıcının yetkili API istekleri buradan geçer: oturum çerezi (HttpOnly) sunucuda okunur ve backend'e
 * Authorization başlığı olarak eklenir. Böylece oturum anahtarı sayfadaki JavaScript'e hiç açılmaz (XSS'te çalınamaz).
 */
async function handle(request: NextRequest, { params }: Context): Promise<NextResponse> {
  const { path } = await params;
  if (!isSafePath(path)) return NextResponse.json({ error: "geçersiz yol" }, { status: 400 });
  if (!isSameSiteRequest(request.headers, request.method)) {
    return NextResponse.json({ error: "istek aynı siteden gelmeli" }, { status: 403 });
  }

  const route = path.join("/");
  if (route === "auth/logout") {
    const response = NextResponse.json({ ok: true });
    clearCookie(response);
    return response;
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const headers = new Headers();
  const contentType = request.headers.get("content-type");
  if (contentType) headers.set("content-type", contentType);
  // Hız sınırları gerçek istemci adresine göre çalışsın (yoksa herkes geçidin adresiyle sayılır)
  for (const h of ["x-forwarded-for", "x-real-ip"]) {
    const v = request.headers.get(h);
    if (v) headers.set(h, v);
  }
  if (token) headers.set("authorization", `Bearer ${token}`);

  const hasBody = !["GET", "HEAD"].includes(request.method);
  let upstream: Response;
  try {
    upstream = await fetch(`${API_BASE}/${route}${request.nextUrl.search}`, {
      method: request.method,
      headers,
      body: hasBody ? request.body : undefined,
      // Akış (ör. dosya yükleme) için gerekli
      duplex: "half",
    } as RequestInit);
  } catch {
    return NextResponse.json({ error: "backend'e ulaşılamadı" }, { status: 502 });
  }

  if ((route === "auth/login" || route === "auth/login/2fa") && request.method === "POST" && upstream.ok) return finishLogin(upstream, request);

  const out = new Headers();
  for (const h of PASS_HEADERS) {
    const v = upstream.headers.get(h);
    if (v) out.set(h, v);
  }
  const response = new NextResponse(upstream.status === 204 ? null : upstream.body, { status: upstream.status, headers: out });
  if (upstream.status === 401 && token) clearCookie(response); // süresi dolmuş/geçersiz oturum çerezini temizle
  return response;
}

export const GET = handle;
export const POST = handle;
export const PUT = handle;
export const PATCH = handle;
export const DELETE = handle;
