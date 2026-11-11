"use client";

import { useEffect, useState } from "react";

// Negatif animation-delay = -(Date.now() % CYCLE_MS): elemanın mount anından bağımsız
// olarak phase(t) = t mod CYCLE_MS olur, yani tüm elemanlar aynı faza oturur. Kategori
// chip'leri gibi key'i değişip sürekli yeniden mount olan elemanlar için de doğru kalsın
// diye her render'da taze hesaplanır (SSR/hydration mismatch olmasın diye ilk render hariç).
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
