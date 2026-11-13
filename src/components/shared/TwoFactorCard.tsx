"use client";

import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { ShieldCheck } from "lucide-react";
import * as accountService from "@/services/accountService";
import { useAdminLang } from "@/lib/admin-i18n";
import { apiErrorText } from "@/lib/api-error-text";

type Phase = "loading" | "off" | "setup" | "codes" | "on";

const input = "rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2";
const primary = "rounded-lg accent-gradient px-4 py-2 text-sm font-semibold text-accent-foreground disabled:opacity-50";

/** Hesap güvenliği: iki aşamalı doğrulamayı (authenticator uygulaması) açma, kapatma ve kurtarma kodları. */
export default function TwoFactorCard() {
  const { t, tf } = useAdminLang();
  const [phase, setPhase] = useState<Phase>("loading");
  const [codesLeft, setCodesLeft] = useState(0);
  const [setup, setSetup] = useState<{ secret: string; otpauthUrl: string } | null>(null);
  const [recovery, setRecovery] = useState<string[]>([]);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    const status = await accountService.getTwoFactorStatus();
    setCodesLeft(status.recoveryCodesLeft);
    setPhase(status.enabled ? "on" : "off");
  }

  useEffect(() => {
    accountService.getTwoFactorStatus().then(
      (status) => {
        setCodesLeft(status.recoveryCodesLeft);
        setPhase(status.enabled ? "on" : "off");
      },
      (err) => {
        setError(apiErrorText(err, t));
        setPhase("off");
      },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try {
      await action();
    } catch (err) {
      setError(apiErrorText(err, t));
    } finally {
      setBusy(false);
    }
  }

  const begin = () =>
    run(async () => {
      setSetup(await accountService.startTwoFactorSetup());
      setCode("");
      setPhase("setup");
    });

  const confirm = () =>
    run(async () => {
      const res = await accountService.enableTwoFactor(code.trim());
      setRecovery(res.codes);
      setCode("");
      setPhase("codes");
    });

  const disable = () =>
    run(async () => {
      await accountService.disableTwoFactor(password, code.trim());
      setPassword("");
      setCode("");
      await refresh();
    });

  return (
    <div className="mx-auto max-w-md">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold tracking-tight">{t("sec_title")}</h1>
        <p className="text-sm text-muted-foreground">{t("sec_subtitle")}</p>
      </div>

      <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-2">
          <ShieldCheck size={20} className={phase === "on" ? "text-green-500" : "text-muted-foreground"} />
          <h2 className="font-semibold">{t("tf_title")}</h2>
          {phase !== "loading" && (
            <span className={`ml-auto rounded-full px-2 py-0.5 text-xs font-medium ${phase === "on" || phase === "codes" ? "bg-green-500/15 text-green-500" : "bg-muted text-muted-foreground"}`}>
              {phase === "on" || phase === "codes" ? t("tf_status_on") : t("tf_status_off")}
            </span>
          )}
        </div>

        {phase === "off" && (
          <>
            <p className="text-sm text-muted-foreground">{t("tf_desc")}</p>
            <button type="button" onClick={begin} disabled={busy} className={primary}>
              {t("tf_enable")}
            </button>
          </>
        )}

        {phase === "setup" && setup && (
          <>
            <p className="text-sm text-muted-foreground">{t("tf_scan_hint")}</p>
            <div className="flex justify-center rounded-xl bg-white p-3">
              <QRCodeSVG value={setup.otpauthUrl} size={176} />
            </div>
            <p className="text-xs text-muted-foreground">
              {t("tf_secret_label")} <code className="break-all font-mono text-foreground">{setup.secret}</code>
            </p>
            <label className="flex flex-col gap-1.5 text-sm font-medium">
              {t("tf_code_label")}
              <input value={code} onChange={(e) => setCode(e.target.value)} inputMode="numeric" autoComplete="one-time-code" maxLength={6} className={input} />
            </label>
            <button type="button" onClick={confirm} disabled={busy || code.trim().length !== 6} className={primary}>
              {t("tf_confirm")}
            </button>
          </>
        )}

        {phase === "codes" && (
          <>
            <p className="text-sm font-medium">{t("tf_recovery_title")}</p>
            <p className="text-sm text-muted-foreground">{t("tf_recovery_hint")}</p>
            <ul className="grid grid-cols-2 gap-2 rounded-xl border border-border bg-background p-3 font-mono text-sm">
              {recovery.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            <div className="flex gap-2">
              <button type="button" onClick={() => navigator.clipboard?.writeText(recovery.join("\n"))} className="rounded-lg border border-border px-3 py-2 text-sm">
                {t("tf_recovery_copy")}
              </button>
              <button
                type="button"
                onClick={() => {
                  setRecovery([]);
                  setPhase("on");
                  setCodesLeft(recovery.length);
                }}
                className={primary}
              >
                {t("tf_recovery_done")}
              </button>
            </div>
          </>
        )}

        {phase === "on" && (
          <>
            <p className="text-sm text-muted-foreground">{tf("tf_codes_left", { count: codesLeft })}</p>
            <p className="text-sm font-medium">{t("tf_disable_title")}</p>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={t("tf_disable_password")} autoComplete="current-password" className={input} />
            <input value={code} onChange={(e) => setCode(e.target.value)} placeholder={t("tf_disable_code")} autoComplete="one-time-code" className={input} />
            <button type="button" onClick={disable} disabled={busy || !password || !code.trim()} className="rounded-lg border border-red-500/50 px-4 py-2 text-sm font-semibold text-red-500 disabled:opacity-50">
              {t("tf_disable_submit")}
            </button>
          </>
        )}

        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      </section>
    </div>
  );
}
