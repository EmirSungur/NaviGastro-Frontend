"use client";

import FlagIcon from "@/components/menu/FlagIcon";
import { useAdminLang } from "@/lib/admin-i18n";

/** Yönetim ve süper admin panellerinin ortak dil seçici (bayrak) düğmeleri. */
export default function LangSwitcher() {
  const { lang, setLang } = useAdminLang();
  return (
    <div className="inline-flex rounded-full border border-border bg-card p-0.5 shadow-sm">
      {(["tr", "en", "ru", "de"] as const).map((l) => (
        <button
          key={l}
          onClick={() => setLang(l)}
          aria-label={l}
          className={`flex size-6 items-center justify-center rounded-full p-1 transition-transform ${
            lang === l ? "accent-gradient scale-105 shadow-[var(--shadow-glow)]" : "opacity-60 hover:opacity-100"
          }`}
        >
          <FlagIcon lang={l} className="size-full" />
        </button>
      ))}
    </div>
  );
}
