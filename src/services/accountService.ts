import type { components } from "@/api/schema";
import { apiFetch } from "./apiClient";

type S = components["schemas"];

/** İki aşamalı doğrulama (giriş yapmış kullanıcının kendi hesabı). */
export const getTwoFactorStatus = () => apiFetch<S["TwoFactorStatusResponse"]>("/account/2fa");

export const startTwoFactorSetup = () => apiFetch<S["TwoFactorSetupResponse"]>("/account/2fa/setup", { method: "POST" });

/** Kodu doğrular, 2FA'yı açar ve kurtarma kodlarını döndürür (yalnızca bu yanıtta görünür). */
export const enableTwoFactor = (code: string) =>
  apiFetch<S["RecoveryCodesResponse"]>("/account/2fa/enable", { method: "POST", body: JSON.stringify({ code }) });

export const disableTwoFactor = (password: string, code: string) =>
  apiFetch<void>("/account/2fa/disable", { method: "POST", body: JSON.stringify({ password, code }) });
