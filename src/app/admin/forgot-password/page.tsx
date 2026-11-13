"use client";

import { useState } from "react";
import Link from "next/link";
import * as authService from "@/services/authService";
import { useAdminLang } from "@/lib/admin-i18n";
import { apiErrorText } from "@/lib/api-error-text";

export default function ForgotPasswordPage() {
  const { t } = useAdminLang();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await authService.forgotPassword(email.trim());
      setSent(true);
    } catch (err) {
      setError(apiErrorText(err, t));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 shadow-sm">
        <h1 className="text-xl font-bold tracking-tight">{t("forgot_title")}</h1>
        <p className="mb-6 mt-1 text-sm text-muted-foreground">{t("forgot_subtitle")}</p>

        {sent ? (
          <p role="status" className="rounded-lg border border-border bg-background p-3 text-sm">{t("forgot_sent")}</p>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="forgot-email" className="text-sm font-medium">{t("forgot_email")}</label>
              <input
                id="forgot-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                placeholder="name@example.com"
              />
            </div>
            {error && <p className="text-sm text-red-600">{error}</p>}
            <button
              type="submit"
              disabled={loading}
              className="rounded-lg accent-gradient px-4 py-2.5 text-sm font-semibold text-accent-foreground shadow-[var(--shadow-glow)] disabled:opacity-50"
            >
              {t("forgot_submit")}
            </button>
          </form>
        )}

        <Link href="/admin/login" className="mt-4 block text-center text-sm text-muted-foreground underline-offset-2 hover:underline">
          {t("back_to_login")}
        </Link>
      </div>
    </div>
  );
}
