import { cookies } from "next/headers";
import { SESSION_COOKIE } from "@/lib/bff";
import { apiRequest } from "./apiClient";

export async function apiFetchServer<T>(path: string, options: RequestInit = {}): Promise<T> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE)?.value ?? null;
  return apiRequest<T>(path, token, options);
}
