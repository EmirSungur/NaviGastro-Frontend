"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import * as authService from "@/services/authService";
import { useAdminLang } from "@/lib/admin-i18n";
import { apiErrorText } from "@/lib/api-error-text";

function ResetPasswordForm() {
  const { t } = useAdminLang();
  const token = useSearchParams().get("token");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!token) return;
    if (password !== confirm) {
      setError(t("reset_mismatch"));
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await authService.resetPassword(token, password);
      setDone(true);
    } catch (err) {
      setError(apiErrorText(err, t));
    } finally {
      setLoading(false);
    }
  }

  const input = "rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2";

  return (
    <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 shadow-sm">
      <h1 className="mb-6 text-xl font-bold tracking-tight">{t("reset_title")}</h1>

      {done ? (
        <p role="status" className="rounded-lg border border-border bg-background p-3 text-sm">{t("reset_done")}</p>
      ) : !token ? (
        <p className="text-sm text-red-600">{t("reset_missing_token")}</p>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="reset-password" className="text-sm font-medium">{t("reset_password")}</label>
            <input id="reset-password" type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="reset-confirm" className="text-sm font-medium">{t("reset_confirm")}</label>
            <input id="reset-confirm" type="password" required autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={input} />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="rounded-lg accent-gradient px-4 py-2.5 text-sm font-semibold text-accent-foreground shadow-[var(--shadow-glow)] disabled:opacity-50"
          >
            {t("reset_submit")}
          </button>
        </form>
      )}

      <Link href="/admin/login" className="mt-4 block text-center text-sm text-muted-foreground underline-offset-2 hover:underline">
        {t("back_to_login")}
      </Link>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </div>
  );
}
