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
  /** Sayaçları, restoranları ve kullanıcı seçeneklerini yeniden okur (bir işlemden sonra). */
  reload: () => Promise<void>;
  /** Yeni müşteri panelini açar (menüden ve her sayfadan erişilir). */
  openOnboarding: () => void;
  /** Bu ekranın tema rengi (tarayıcıda saklanır). */
  themeId: string;
  setThemeId: (id: string) => void;
  /** Aydınlık / karanlık mod (tarayıcıda saklanır). */
  mode: "dark" | "light";
  setMode: (mode: "dark" | "light") => void;
}

const THEME_STORAGE_KEY = "navigastro_superadmin_theme";

const MODE_STORAGE_KEY = "navigastro_superadmin_mode";

/** Aydınlık mod yüzey renkleri; vurgu rengi temadan gelir. */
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

/** Süper admin sayfalarının ortak verisi: menüdeki sayaçlar, restoran listesi, kullanıcı seçenekleri. */
export function useSuperAdminData(): SuperAdminData {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error("useSuperAdminData must be used within SuperAdminShell");
  return ctx;
}

/**
 * Süper admin kabuğu: sol menü + içerik alanı. Sayfalar arasında kalıcıdır (gezinirken yeniden kurulmaz), bu yüzden
 * menüdeki sayaçlar ve "Yeni müşteri" paneli her sayfada aynı kalır.
 */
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
      // Depolama yalnızca tarayıcıda okunabilir; sunucu çıktısıyla uyuşmazlık olmasın diye mount sonrası uygulanır.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved) setThemeIdState(saved);
      if (localStorage.getItem(MODE_STORAGE_KEY) === "light") setModeState("light");
    } catch {
      /* depolama kapalıysa varsayılan tema */
    }
  }, []);

  const setMode = useCallback((m: "dark" | "light") => {
    setModeState(m);
    try {
      localStorage.setItem(MODE_STORAGE_KEY, m);
    } catch {
      /* kalıcı olmasa da seçim bu oturumda geçerli */
    }
  }, []);

  const setThemeId = useCallback((id: string) => {
    setThemeIdState(id);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, id);
    } catch {
      /* kalıcı olmasa da seçim bu oturumda geçerli */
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
            // Yeni müşteri oluşunca doğrudan restoranlar sayfasına götür (sunucu verisi yeniden çekilir).
            router.push("/superadmin/restaurants");
            router.refresh();
          }}
        />
      </ToastProvider>
    </DataContext.Provider>
  );
}
