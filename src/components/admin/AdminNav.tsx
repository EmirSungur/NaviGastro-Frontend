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

const links = [
  { href: "", label: "Kategoriler", icon: LayoutGrid },
  { href: "/products", label: "Ürünler", icon: UtensilsCrossed },
  { href: "/allergens", label: "Alerjenler", icon: ShieldAlert },
  { href: "/tags", label: "Etiketler", icon: Tag },
  { href: "/qr", label: "QR Kod", icon: QrCode },
  { href: "/settings", label: "Ayarlar", icon: SettingsIcon },
];

export default function AdminNav() {
  const pathname = usePathname();
  const router = useRouter();
  const params = useParams<{ slug: string }>();
  const base = `/admin/${params.slug}`;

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
        <div className="mb-4 flex items-center gap-2 px-2">
          <Image src="/brand-logo.png" alt="" width={32} height={32} className="size-8 rounded-full object-cover" />
          <span className="font-bold tracking-tight">NaviGastro</span>
        </div>
        {links.map(({ href, label, icon: Icon }) => {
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
              {label}
            </Link>
          );
        })}
        <button
          onClick={handleLogout}
          className="mt-auto flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-muted"
        >
          <LogOut size={17} />
          Çıkış Yap
        </button>
      </nav>

      {/* Mobile top bar */}
      <div className="fixed inset-x-0 top-0 z-30 flex items-center justify-between border-b border-border glass px-4 py-3 md:hidden">
        <div className="flex items-center gap-2">
          <Image src="/brand-logo.png" alt="" width={28} height={28} className="size-7 rounded-full object-cover" />
          <span className="font-bold tracking-tight">NaviGastro</span>
        </div>
        <button onClick={handleLogout} aria-label="Çıkış Yap" className="text-red-500">
          <LogOut size={19} />
        </button>
      </div>

      {/* Mobile bottom tab bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 flex border-t border-border glass md:hidden">
        {links.map(({ href, label, icon: Icon }) => {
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
              {label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
