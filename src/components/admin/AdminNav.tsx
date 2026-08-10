"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useParams, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  LayoutGrid,
  UtensilsCrossed,
  QrCode,
  Settings as SettingsIcon,
  LogOut,
  ShieldAlert,
  Tag,
} from "lucide-react";
import { useAdminLang, type AdminDictKey } from "@/lib/admin-i18n";
import FlagIcon from "@/components/menu/FlagIcon";

const links: { href: string; labelKey: AdminDictKey; icon: typeof UtensilsCrossed }[] = [
  { href: "/products", labelKey: "nav_products", icon: UtensilsCrossed },
  { href: "/categories", labelKey: "nav_categories", icon: LayoutGrid },
  { href: "/allergens", labelKey: "nav_allergens", icon: ShieldAlert },
  { href: "/tags", labelKey: "nav_tags", icon: Tag },
  { href: "/qr", labelKey: "nav_qr", icon: QrCode },
  { href: "/settings", labelKey: "nav_settings", icon: SettingsIcon },
];

function LangSwitcher({ compact = false }: { compact?: boolean }) {
  const { lang, setLang } = useAdminLang();
  return (
    <div className={`flex rounded-full border border-border bg-card p-0.5 shadow-sm ${compact ? "" : "self-start"}`}>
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

export default function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();
  const params = useParams<{ slug: string }>();
  const base = `/admin/${params.slug}`;
  const { t } = useAdminLang();

  async function handleLogout() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/admin/login");
    router.refresh();
  }

  return (
    <>
      {/* Desktop sidebar */}
      <nav className="hidden w-56 border-r border-border glass md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:flex-col md:gap-1 md:overflow-y-auto md:p-4">
        <div className="mb-3 flex items-center gap-2 px-2">
          <Image src="/brand-logo.png" alt="" width={32} height={32} className="size-8 rounded-full object-cover" />
          <span className="font-bold tracking-tight">NaviGastro</span>
        </div>
        <div className="mb-3 px-2">
          <LangSwitcher />
        </div>
        {links.map(({ href, labelKey, icon: Icon }) => {
          const full = `${base}${href}`;
          const active = pathname === full;
          return (
            <Link
              key={href}
              href={full}
              className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                active
                  ? "accent-gradient text-accent-foreground shadow-[var(--shadow-glow)]"
                  : "text-foreground/80 hover:bg-muted"
              }`}
            >
              <Icon size={17} />
              {t(labelKey)}
            </Link>
          );
        })}
        <button
          onClick={handleLogout}
          className="mt-auto flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-muted"
        >
          <LogOut size={17} />
          {t("nav_logout")}
        </button>
      </nav>

      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-30 flex items-center justify-between border-b border-border glass px-4 py-3 md:hidden">
        <div className="flex items-center gap-2">
          <Image src="/brand-logo.png" alt="" width={28} height={28} className="size-7 rounded-full object-cover" />
          <span className="font-bold tracking-tight">NaviGastro</span>
        </div>
        <div className="flex items-center gap-2">
          <LangSwitcher compact />
          <button onClick={handleLogout} aria-label={t("nav_logout")} className="text-red-500">
            <LogOut size={19} />
          </button>
        </div>
      </div>

      {/* Mobile bottom tab bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border glass md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        {links.map(({ href, labelKey, icon: Icon }) => {
          const full = `${base}${href}`;
          const active = pathname === full;
          return (
            <Link
              key={href}
              href={full}
              className={`flex flex-1 flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${
                active ? "text-accent" : "text-muted-foreground"
              }`}
            >
              <span
                className={`flex items-center justify-center rounded-full px-3 py-0.5 ${
                  active ? "accent-gradient shadow-[var(--shadow-glow)]" : ""
                }`}
              >
                <Icon size={19} className={active ? "text-accent-foreground" : ""} />
              </span>
              {t(labelKey)}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
