import { useEffect, useRef } from "react";

const EDGE = 110; // ekranın üst/alt kenarından bu kadar piksel içeri girince kaydırma başlar
const MAX_SPEED = 26; // kare başına en fazla piksel

/** İşaretçi ekranın üst/alt kenarına yaklaştıkça kaydırma miktarı: kenara ne kadar yakınsa o kadar hızlı. Ortada 0. */
export function autoScrollDelta(clientY: number, viewportHeight: number): number {
  if (clientY < EDGE) {
    const ratio = Math.min(1, (EDGE - clientY) / EDGE);
    return -Math.max(1, Math.round(ratio * MAX_SPEED));
  }
  if (clientY > viewportHeight - EDGE) {
    const ratio = Math.min(1, (clientY - (viewportHeight - EDGE)) / EDGE);
    return Math.max(1, Math.round(ratio * MAX_SPEED));
  }
  return 0;
}

/**
 * Sürükleme sürerken işaretçi ekran kenarındaysa sayfayı sürekli kaydırır; fare hareket etmese de devam eder.
 * Uzun listelerde bir öğeyi en başa ya da sona taşıyabilmek için gerekir. Sayfa kayınca altındaki öğe değişir,
 * bu yüzden her kaydırmadan sonra onScrolled(y) çağrılır.
 */
export function useDragAutoScroll(active: boolean, onScrolled: (clientY: number) => void) {
  const callback = useRef(onScrolled);
  useEffect(() => {
    callback.current = onScrolled;
  });

  useEffect(() => {
    if (!active) return;
    let y: number | null = null;
    let frame = 0;

    const onMove = (e: PointerEvent) => {
      y = e.clientY;
    };
    const tick = () => {
      if (y !== null) {
        const delta = autoScrollDelta(y, window.innerHeight);
        if (delta !== 0) {
          window.scrollBy(0, delta);
          callback.current(y);
        }
      }
      frame = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove);
    frame = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("pointermove", onMove);
      cancelAnimationFrame(frame);
    };
  }, [active]);
}
