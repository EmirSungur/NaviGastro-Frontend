import { cookies } from "next/headers";
import { apiRequest, TOKEN_COOKIE } from "./apiClient";

/** Server Component'lerde (page.tsx/layout.tsx) SSR sırasında token'ı next/headers ile okur. */
export async function apiFetchServer<T>(path: string, options: RequestInit = {}): Promise<T> {
  const cookieStore = await cookies();
  const token = cookieStore.get(TOKEN_COOKIE)?.value ?? null;
  return apiRequest<T>(path, token, options);
}
