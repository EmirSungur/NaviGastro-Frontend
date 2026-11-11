"use client";

import { createContext, useContext } from "react";
import type { AppConfigDto } from "@/services/backendTypes";

const AppConfigContext = createContext<AppConfigDto | null>(null);

/** Sunucu sınırlarını (görsel boyutu, şifre uzunluğu) bileşenlere verir. Değerler backend'den gelir, burada sabit yoktur. */
export function AppConfigProvider({ config, children }: { config: AppConfigDto | null; children: React.ReactNode }) {
  return <AppConfigContext.Provider value={config}>{children}</AppConfigContext.Provider>;
}

/** null: sınırlar öğrenilemedi; bu durumda istemci ön kontrol yapmaz, asıl kontrolü backend yapar. */
export function useAppConfig(): AppConfigDto | null {
  return useContext(AppConfigContext);
}
