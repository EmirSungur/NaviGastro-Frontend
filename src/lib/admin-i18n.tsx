"use client";

import { createContext, useContext, useEffect, useState } from "react";
import type { Lang } from "@/lib/types";
import { de } from "./i18n/de";
import { en } from "./i18n/en";
import { ru } from "./i18n/ru";
import { tr } from "./i18n/tr";

export const ADMIN_LANG_STORAGE_KEY = "navigastro_admin_lang";
export const SUPERADMIN_LANG_STORAGE_KEY = "navigastro_superadmin_lang";

export const ADMIN_DICT = { tr, en, ru, de } as const;

export type AdminDictKey = keyof (typeof ADMIN_DICT)["tr"];

interface AdminLangContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: AdminDictKey) => string;
  tf: (key: AdminDictKey, params: Record<string, string | number>) => string;
  locale: string;
}

const AdminLangContext = createContext<AdminLangContextValue | null>(null);

export function AdminLangProvider({
  children,
  storageKey = ADMIN_LANG_STORAGE_KEY,
}: {
  children: React.ReactNode;
  storageKey?: string;
}) {
  const [lang, setLangState] = useState<Lang>("tr");

  useEffect(() => {
    const stored = localStorage.getItem(storageKey);
    if (stored === "tr" || stored === "en" || stored === "ru" || stored === "de") {
      // Client-only değer: hydration uyuşmazlığı olmasın diye mount sonrası okunur.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLangState(stored);
    }
  }, [storageKey]);

  function setLang(next: Lang) {
    setLangState(next);
    localStorage.setItem(storageKey, next);
  }

  function t(key: AdminDictKey): string {
    return ADMIN_DICT[lang][key] ?? ADMIN_DICT.tr[key];
  }

  function tf(key: AdminDictKey, params: Record<string, string | number>): string {
    return t(key).replace(/\{(\w+)\}/g, (m, name: string) => (name in params ? String(params[name]) : m));
  }

  const locale = { tr: "tr-TR", en: "en-GB", ru: "ru-RU", de: "de-DE" }[lang];

  return <AdminLangContext.Provider value={{ lang, setLang, t, tf, locale }}>{children}</AdminLangContext.Provider>;
}

export function useAdminLang(): AdminLangContextValue {
  const ctx = useContext(AdminLangContext);
  if (!ctx) throw new Error("useAdminLang must be used within AdminLangProvider");
  return ctx;
}
