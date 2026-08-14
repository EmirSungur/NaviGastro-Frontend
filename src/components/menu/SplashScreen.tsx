"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { UtensilsCrossed } from "lucide-react";

const FADE_MS = 250;
const SEEN_KEY = "navigastro_splash_seen";

export default function SplashScreen({
  name,
  logoUrl,
  durationMs = 800,
  nameFontClassName = "",
}: {
  name: string;
  logoUrl: string | null;
  durationMs?: number;
  nameFontClassName?: string;
}) {
  const [fading, setFading] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const alreadySeen = sessionStorage.getItem(SEEN_KEY) === "1";
    if (reducedMotion || alreadySeen) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- matchMedia/sessionStorage are only available after mount (SSR-safe)
      setHidden(true);
      return;
    }
    sessionStorage.setItem(SEEN_KEY, "1");
    const fadeTimer = setTimeout(() => setFading(true), durationMs);
    const hideTimer = setTimeout(() => setHidden(true), durationMs + FADE_MS);
    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(hideTimer);
    };
  }, [durationMs]);

  if (hidden) return null;

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center gap-4 bg-background transition-opacity duration-500 ${
        fading ? "pointer-events-none opacity-0" : "opacity-100"
      }`}
    >
      <span className="animate-splash-ambient pointer-events-none absolute inset-0 accent-gradient opacity-[0.08] blur-3xl" />

      <div className="relative flex items-center justify-center">
        <span className="animate-splash-glow absolute size-44 rounded-full accent-gradient blur-3xl" />
        <div className="animate-splash-pop relative">
          {logoUrl ? (
            <Image
              src={logoUrl}
              alt={name}
              width={144}
              height={144}
              className="size-36 rounded-[2rem] object-cover shadow-[var(--shadow-glow)]"
            />
          ) : (
            <div className="flex size-36 items-center justify-center rounded-[2rem] accent-gradient text-accent-foreground shadow-[var(--shadow-glow)]">
              <UtensilsCrossed size={56} />
            </div>
          )}
        </div>
      </div>
      <h1
        className={`animate-splash-title accent-gradient-text px-6 text-center text-4xl font-bold tracking-tight ${nameFontClassName}`}
      >
        {name}
      </h1>
      <div className="animate-splash-fade-in flex gap-2">
        <span className="animate-splash-dot size-2 rounded-full bg-accent [animation-delay:-0.3s]" />
        <span className="animate-splash-dot size-2 rounded-full bg-accent [animation-delay:-0.15s]" />
        <span className="animate-splash-dot size-2 rounded-full bg-accent" />
      </div>
    </div>
  );
}
