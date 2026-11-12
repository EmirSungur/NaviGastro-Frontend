"use client";

import { useEffect, useState } from "react";

// Negatif delay = -(now % CYCLE): tüm elemanlar aynı faza oturur; her render'da taze hesaplanır (ilk render hariç, hydration için).
const CYCLE_MS = 2600;

export function useGlowDelay(): string | undefined {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- mount sonrası bir kez işaretlenir; faz hesabı her render'da taze yapılır
    setMounted(true);
  }, []);

  if (!mounted) return undefined;
  // eslint-disable-next-line react-hooks/purity -- kasıtlı: bkz. dosya başındaki açıklama
  return `${-(Date.now() % CYCLE_MS)}ms`;
}
