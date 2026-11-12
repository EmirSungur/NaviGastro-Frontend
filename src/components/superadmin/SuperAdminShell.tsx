"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import * as superAdminService from "@/services/superAdminService";
import type { SuperAdminRestaurantDto, SuperAdminStatsDto, UserRefDto } from "@/services/backendTypes";
import { getTheme, themeCssVars } from "@/lib/themes";
import OnboardingDrawer from "./OnboardingDrawer";
import SuperAdminNav from "./SuperAdminNav";
import { ToastProvider } from "./Toast";

interface SuperAdminData {
  stats: SuperAdminStatsDto;
  restaurants: SuperAdminRestaurantDto[];
  options: UserRefDto[];
  reload: () => Promise<void>;
  openOnboarding: () => void;
  themeId: string;
  setThemeId: (id: string) => void;
  mode: "dark" | "light";
  setMode: (mode: "dark" | "light") => void;
}

const THEME_STORAGE_KEY = "navigastro_superadmin_theme";

const MODE_STORAGE_KEY = "navigastro_superadmin_mode";

const LIGHT_SURFACE = {
  ["--background" as string]: "#f5f8f8",
  ["--foreground" as string]: "#0f1a1a",
  ["--card" as string]: "#ffffff",
  ["--card-hover" as string]: "#eef3f3",
  ["--muted" as string]: "#edf2f2",
  ["--muted-foreground" as string]: "#586868",
  ["--border" as string]: "#d9e2e2",
} as React.CSSProperties;

const DataContext = createContext<SuperAdminData | null>(null);

export function useSuperAdminData(): SuperAdminData {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useSuperAdminData must be used within SuperAdminShell");
  return ctx;
}

export default function SuperAdminShell({
  initialStats,
  initialRestaurants,
  initialOptions,
  children,
}: {
  initialStats: SuperAdminStatsDto;
  initialRestaurants: SuperAdminRestaurantDto[];
  initialOptions: UserRefDto[];
  children: ReactNode;
}) {
  const router = useRouter();
  const [stats, setStats] = useState(initialStats);
  const [restaurants, setRestaurants] = useState(initialRestaurants);
  const [options, setOptions] = useState(initialOptions);
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [themeId, setThemeIdState] = useState("emerald");
  const [mode, setModeState] = useState<"dark" | "light">("dark");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      // localStorage yalnızca mount sonrası okunabilir.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setThemeIdState(saved);
      if (localStorage.getItem(MODE_STORAGE_KEY) === "light") setModeState("light");
    } catch {
      /* yoksay */
    }
  }, []);

  const setMode = useCallback((m: "dark" | "light") => {
    setModeState(m);
    try {
      localStorage.setItem(MODE_STORAGE_KEY, m);
    } catch {
      /* yoksay */
    }
  }, []);

  const setThemeId = useCallback((id: string) => {
    setThemeIdState(id);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, id);
    } catch {
      /* yoksay */
    }
  }, []);

  const reload = useCallback(async () => {
    const [s, r, o] = await Promise.all([
      superAdminService.getStats(),
      superAdminService.listRestaurants(),
      superAdminService.listUserOptions(),
    ]);
    setStats(s);
    setRestaurants(r);
    setOptions(o);
  }, []);

  const value = useMemo<SuperAdminData>(
    () => ({ stats, restaurants, options, reload, openOnboarding: () => setOnboardingOpen(true), themeId, setThemeId, mode, setMode }),
    [stats, restaurants, options, reload, themeId, setThemeId, mode, setMode],
  );

  return (
    <DataContext.Provider value={value}>
      <ToastProvider>
        <div className="min-h-screen bg-background text-foreground" style={{ ...themeCssVars(getTheme(themeId)), ...(mode === "light" ? LIGHT_SURFACE : {}) }}>
          <SuperAdminNav />
          <main className="px-4 pb-12 pt-[112px] md:px-8 md:pb-8 md:pl-64 md:pt-8">
            <div className="mx-auto max-w-4xl">{children}</div>
          </main>
        </div>
        <OnboardingDrawer
          open={onboardingOpen}
          onClose={() => setOnboardingOpen(false)}
          onDone={async () => {
            await reload();
            router.push("/superadmin/restaurants");
            router.refresh();
          }}
        />
      </ToastProvider>
    </DataContext.Provider>
  );
}
