"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";

export default function ScrollToTopButton({ label = "Back to top" }: { label?: string }) {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    function onScroll() {
      setVisible(window.scrollY > 480);
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  if (!visible) return null;

  function smoothScrollToTop(durationMs = 2000) {
    const start = window.scrollY;
    const startTime = performance.now();
    const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

    function step(now: number) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / durationMs, 1);
      window.scrollTo(0, start * (1 - easeInOutCubic(progress)));
      if (progress < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  return (
    <button
      onClick={() => smoothScrollToTop()}
      aria-label={label}
      style={{ bottom: "calc(1.5rem + env(safe-area-inset-bottom))" }}
      className="animate-fade-in fixed right-4 z-30 flex size-11 items-center justify-center rounded-full accent-gradient text-accent-foreground shadow-[var(--shadow-glow)] transition-transform hover:-translate-y-0.5 hover:scale-105 active:scale-95"
    >
      <ArrowUp size={20} />
    </button>
  );
}
