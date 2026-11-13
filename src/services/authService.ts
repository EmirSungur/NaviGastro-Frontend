import { apiFetch } from "./apiClient";
import type { LoginResponseDto } from "./backendTypes";

/** Token tarayıcıya hiç gelmez: /bff geçidi onu HttpOnly çereze yazar. */
export type LoginResult = Omit<LoginResponseDto, "token">;

export async function login(identifier: string, password: string): Promise<LoginResult> {
  return apiFetch<LoginResult>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ identifier, password }),
  });
}

/** Oturum çerezini sunucu temizler (HttpOnly olduğu için JavaScript silemez). */
export async function logout(): Promise<void> {
  await apiFetch<void>("/auth/logout", { method: "POST" }).catch(() => undefined);
}

/** Şifre sıfırlama bağlantısı ister; hesap olsun olmasın yanıt aynıdır. */
export async function forgotPassword(email: string): Promise<void> {
  await apiFetch<void>("/auth/forgot-password", { method: "POST", body: JSON.stringify({ email }) });
}

export async function resetPassword(token: string, newPassword: string): Promise<void> {
  await apiFetch<void>("/auth/reset-password", { method: "POST", body: JSON.stringify({ token, newPassword }) });
}
