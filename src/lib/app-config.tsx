"use client";

import { createContext, useContext } from "react";
import type { AppConfigDto } from "@/services/backendTypes";

const AppConfigContext = createContext<AppConfigDto | null>(null);

export function AppConfigProvider({ config, children }: { config: AppConfigDto | null; children: React.ReactNode }) {
  return <AppConfigContext.Provider value={config}>{children}</AppConfigContext.Provider>;
}

/** null: sınırlar öğrenilemedi, ön kontrol yapılmaz (backend zaten kontrol eder). */
export function useAppConfig(): AppConfigDto | null {
  return useContext(AppConfigContext);
}
