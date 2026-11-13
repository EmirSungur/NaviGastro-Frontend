import { NextResponse, type NextRequest } from "next/server";
import { SESSION_COOKIE } from "@/lib/bff";

/** UX kısayolu; gerçek yetkilendirme backend'de. */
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
  const token = request.cookies.get(SESSION_COOKIE)?.value ?? null;
  const isAuthenticated = !!token && !isTokenExpired(token);

  const path = request.nextUrl.pathname;
  const isAdminRoute = path.startsWith("/admin") || path.startsWith("/superadmin");
  const isLoginRoute = path === "/admin/login";
  const isPublicAuthRoute = path === "/admin/forgot-password" || path === "/admin/reset-password";

  if (isAdminRoute && !isLoginRoute && !isPublicAuthRoute && !isAuthenticated) {
    const url = request.nextUrl.clone();
    url.pathname = "/admin/login";
    const response = NextResponse.redirect(url);
    if (token) response.cookies.delete(SESSION_COOKIE);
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
  matcher: ["/admin/:path*", "/superadmin/:path*"],
};
