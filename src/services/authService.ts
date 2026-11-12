import { apiFetch, clearStoredToken, setStoredToken } from "./apiClient";
import type { LoginResponseDto } from "./backendTypes";

export async function login(identifier: string, password: string): Promise<LoginResponseDto> {
  const result = await apiFetch<LoginResponseDto>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ identifier, password }),
  });
  setStoredToken(result.token, result.expiresInSeconds);
  return result;
}

export function logout(): void {
  clearStoredToken();
}
