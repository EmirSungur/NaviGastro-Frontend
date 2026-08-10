"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import { useAdminLang } from "@/lib/admin-i18n";
import FlagIcon from "@/components/menu/FlagIcon";

export default function AdminLoginPage() {
  const router = useRouter();
  const { lang, setLang, t } = useAdminLang();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const supabase = createClient();
    const trimmed = identifier.trim();

    let email = trimmed;
    if (!trimmed.includes("@")) {
      const { data, error: lookupError } = await supabase.rpc("get_email_by_username", {
        p_username: trimmed,
      });
      if (lookupError || !data) {
        setLoading(false);
        setError(t("login_error"));
        return;
      }
      email = data;
    }

    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password });

    setLoading(false);
    if (signInError) {
      setError(t("login_error"));
      return;
    }
    router.push("/admin");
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
          <h1 className="text-xl font-bold tracking-tight">{t("login_title")}</h1>
          <p className="text-sm text-muted-foreground">{t("login_subtitle")}</p>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium">{t("login_identifier")}</label>
            <input
              type="text"
              required
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
              placeholder="ornek@restoran.com"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm font-medium">{t("login_password")}</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
              placeholder="••••••••"
            />
          </div>

          {error && <p className="text-sm text-red-600">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="mt-2 rounded-lg accent-gradient px-4 py-2.5 text-sm font-semibold text-accent-foreground shadow-[var(--shadow-glow)] transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {loading ? t("login_submitting") : t("login_submit")}
          </button>
        </form>
      </div>
    </div>
  );
}
