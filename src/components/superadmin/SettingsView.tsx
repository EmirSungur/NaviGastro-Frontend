"use client";

import { Check, Moon, Sun } from "lucide-react";
import FlagIcon from "@/components/menu/FlagIcon";
import { useAdminLang } from "@/lib/admin-i18n";
import { THEMES } from "@/lib/themes";
import { useSuperAdminData } from "./SuperAdminShell";

const LANGS = [
  { id: "tr", label: "Türkçe" },
  { id: "en", label: "English" },
  { id: "ru", label: "Русский" },
  { id: "de", label: "Deutsch" },
] as const;

/** Süper admin ekranının kişisel ayarları: dil ve tema. Tarayıcıda saklanır; restoran panellerini etkilemez. */
export default function SettingsView() {
  const { t, lang, setLang } = useAdminLang();
  const { themeId, setThemeId, mode, setMode } = useSuperAdminData();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold tracking-tight">{t("sa_nav_settings")}</h1>

      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold">{t("sa_settings_lang")}</h2>
        <p className="mb-3 text-xs text-muted-foreground">{t("sa_settings_lang_hint")}</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {LANGS.map((l) => (
            <button
              key={l.id}
              onClick={() => setLang(l.id)}
              aria-pressed={lang === l.id}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                lang === l.id ? "border-accent bg-muted" : "border-border hover:border-accent/40"
              }`}
            >
              <FlagIcon lang={l.id} className="size-5" />
              <span className="flex-1 text-left">{l.label}</span>
              {lang === l.id && <Check size={14} className="text-accent" />}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold">{t("sa_settings_mode")}</h2>
        <p className="mb-3 text-xs text-muted-foreground">{t("sa_settings_mode_hint")}</p>
        <div className="grid grid-cols-2 gap-2">
          {(["dark", "light"] as const).map((m) => (
            <button
              key={m}
              onClick={() => setMode(m)}
              aria-pressed={mode === m}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                mode === m ? "border-accent bg-muted" : "border-border hover:border-accent/40"
              }`}
            >
              {m === "dark" ? <Moon size={16} /> : <Sun size={16} />}
              <span className="flex-1 text-left">{t(m === "dark" ? "sa_mode_dark" : "sa_mode_light")}</span>
              {mode === m && <Check size={14} className="text-accent" />}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4">
        <h2 className="text-sm font-semibold">{t("sa_settings_theme")}</h2>
        <p className="mb-3 text-xs text-muted-foreground">{t("sa_settings_theme_hint")}</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {THEMES.map((th) => (
            <button
              key={th.id}
              onClick={() => setThemeId(th.id)}
              aria-pressed={themeId === th.id}
              title={th.description}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-sm ${
                themeId === th.id ? "border-accent bg-muted" : "border-border hover:border-accent/40"
              }`}
            >
              <span
                className="size-5 shrink-0 rounded-full"
                style={{ background: `linear-gradient(120deg, ${th.accent}, ${th.accent2})` }}
              />
              <span className="flex-1 truncate text-left">{th.label}</span>
              {themeId === th.id && <Check size={14} className="text-accent" />}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
