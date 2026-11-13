"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import * as authService from "@/services/authService";
import { useAdminLang } from "@/lib/admin-i18n";
import { ApiError } from "@/services/apiClient";
import { apiErrorText } from "@/lib/api-error-text";
import FlagIcon from "@/components/menu/FlagIcon";

export default function AdminLoginPage() {
  const router = useRouter();
  const { lang, setLang, t } = useAdminLang();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  // 2FA açık hesapta parola sonrası ikinci adım
  const [challenge, setChallenge] = useState<string | null>(null);
  const [code, setCode] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    let result;
    try {
      result = challenge
        ? await authService.loginWithTwoFactor(challenge, code.trim())
        : await authService.login(identifier.trim(), password);
    } catch (err) {
      setLoading(false);
      const errCode = err instanceof ApiError ? err.code : undefined;
      // Doğrulama süresi dolduysa parola adımına dön
      if (errCode === "TWO_FACTOR_CHALLENGE_INVALID") {
        setChallenge(null);
        setCode("");
      }
      setError(errCode && errCode !== "INVALID_CREDENTIALS" ? apiErrorText(err, t) : t("login_error"));
      return;
    }

    setLoading(false);
    if (result.twoFactorRequired && result.challenge) {
      setChallenge(result.challenge);
      return;
    }
    router.push(result.role === "SUPER_ADMIN" ? "/superadmin" : "/admin");
    router.refresh();
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 shadow-sm">
        <div className="mb-4 flex justify-center">
          <div className="flex rounded-full border border-border bg-background p-0.5 shadow-sm">
            {(["tr", "en", "ru", "de"] as const).map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLang(l)}
                aria-label={l}
                className={`flex size-7 items-center justify-center rounded-full p-1 transition-transform ${
                  lang === l ? "accent-gradient scale-105 shadow-[var(--shadow-glow)]" : "opacity-60 hover:opacity-100"
                }`}
              >
                <FlagIcon lang={l} className="size-full" />
              </button>
            ))}
          </div>
        </div>

        <div className="mb-6 flex flex-col items-center gap-2 text-center">
          <Image
            src="/brand-logo.png"
            alt="NaviGastro"
            width={56}
            height={56}
            className="size-14 rounded-2xl object-cover shadow-[var(--shadow-glow)]"
          />
          <h1 className="text-xl font-bold tracking-tight">{challenge ? t("login_2fa_title") : t("login_title")}</h1>
          <p className="text-sm text-muted-foreground">{challenge ? t("login_2fa_hint") : t("login_subtitle")}</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          {challenge ? (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="login-code" className="text-sm font-medium">{t("login_2fa_code")}</label>
              <input
                id="login-code"
                type="text"
                required
                autoFocus
                autoComplete="one-time-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-center text-lg tracking-widest outline-none ring-accent/30 focus:ring-2"
              />
            </div>
          ) : (
          <>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="login-identifier" className="text-sm font-medium">{t("login_identifier")}</label>
            <input
              id="login-identifier"
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
              placeholder="name@example.com"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="login-password" className="text-sm font-medium">{t("login_password")}</label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
              placeholder="••••••••"
            />
          </div>
          </>
          )}

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 rounded-lg accent-gradient px-4 py-2.5 text-sm font-semibold text-accent-foreground shadow-[var(--shadow-glow)] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {loading ? t("login_submitting") : challenge ? t("login_2fa_submit") : t("login_submit")}
          </button>
          {challenge && (
            <button
              type="button"
              onClick={() => {
                setChallenge(null);
                setCode("");
                setError(null);
              }}
              className="text-center text-sm text-muted-foreground hover:underline"
            >
              {t("login_2fa_back")}
            </button>
          )}
        </form>
        {!challenge && <Link href="/admin/forgot-password" className="mt-4 block text-center text-sm text-muted-foreground underline-offset-2 hover:underline">
          {t("forgot_link")}
        </Link>}
      </div>
    </div>
  );
}
