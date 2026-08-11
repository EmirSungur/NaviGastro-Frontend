import { NextResponse, type NextRequest } from "next/server";

const TOKEN_COOKIE = "navigastro_token";

/**
 * JWT'nin süresi dolmuş mu diye bakmak için payload'ı imza doğrulamadan çözer —
 * bu sadece bir UX kısayolu (gereksiz yere login'e düşmemek/düşürmek). Gerçek
 * yetkilendirme her istekte backend'de (Spring Security JWT filtresi) yapılır.
 */
function isTokenExpired(token: string): boolean {
  try {
    const payloadB64 = token.split(".")[1];
    if (!payloadB64) return true;
    const normalized = payloadB64.replace(/-/g, "+").replace(/_/g, "/");
    const json = atob(normalized);
    const payload = JSON.parse(json) as { exp?: number };
    if (!payload.exp) return false;
    return Date.now() >= payload.exp * 1000;
  } catch {
    return true;
  }
}

export async function proxy(request: NextRequest) {
  const token = request.cookies.get(TOKEN_COOKIE)?.value ?? null;
  const isAuthenticated = !!token && !isTokenExpired(token);

  const isAdminRoute = request.nextUrl.pathname.startsWith("/admin");
  const isLoginRoute = request.nextUrl.pathname === "/admin/login";

  if (isAdminRoute && !isLoginRoute && !isAuthenticated) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    const response = NextResponse.redirect(url);
    if (token) response.cookies.delete(TOKEN_COOKIE);
    return response;
  }

  if (isLoginRoute && isAuthenticated) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin";
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
