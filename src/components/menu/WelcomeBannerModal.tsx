"use client";

import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useFocusTrap } from "@/lib/useFocusTrap";

const SWIPE_THRESHOLD = 40;
const SEEN_KEY_PREFIX = "navigastro_welcome_seen_";
const MANUAL_SWIPE_PAUSE_MS = 45000;

function Slide({ src }: { src: string }) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const loaded = loadedSrc === src;

  useEffect(() => {
    const img = new Image();
    img.onload = () => setLoadedSrc(src);
    img.src = src;
    if (img.complete) queueMicrotask(() => setLoadedSrc(src));
  }, [src]);

  return (
    <div className="absolute inset-0">
      {!loaded && <div className="skeleton-shimmer absolute inset-0" />}
      <div
        className="h-full w-full bg-cover bg-center transition-opacity duration-500 [-webkit-touch-callout:none] [-webkit-user-drag:none]"
        style={{ backgroundImage: `url(${src})`, opacity: loaded ? 1 : 0 }}
      />
    </div>
  );
}

/**
 * QR okutulup menü açıldığında, splash ekranından hemen sonra bir kez gösterilen,
 * "X" ile kapatılabilen tam ekrana yakın (kaplama oranı sabit, kenarlarda boşluk bırakır)
 * duyuru/kampanya kartı. Görsel yoksa hiç render edilmez. Oturum başına bir kez gösterilir.
 */
export default function WelcomeBannerModal({
  images,
  slideSeconds = 5,
  showAfterMs = 0,
  closeLabel = "Close",
}: {
  images: string[];
  slideSeconds?: number;
  showAfterMs?: number;
  closeLabel?: string;
}) {
  const intervalMs = Math.max(2, slideSeconds) * 1000;
  const [index, setIndex] = useState(0);
  const [open, setOpen] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const startX = useRef<number | null>(null);
  const swiping = useRef(false);
  // Kullanıcı elle kaydırdığında bir sonraki otomatik geçiş 45sn'ye uzatılır — banner'ı okuması
  // için zaman tanır. Elle müdahale olmadıkça normal süre (intervalMs) hep aynı kalır.
  const nextDelayMs = useRef(intervalMs);
  useFocusTrap(dialogRef);

  useEffect(() => {
    if (images.length === 0) return;
    const key = SEEN_KEY_PREFIX + window.location.pathname;
    const alreadySeen = sessionStorage.getItem(key) === "1";
    if (alreadySeen) return;

    const timer = setTimeout(() => {
      sessionStorage.setItem(key, "1");
      // eslint-disable-next-line react-hooks/set-state-in-effect -- timer callback, not render-time
      setOpen(true);
    }, showAfterMs);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!open || images.length < 2) return;
    const id = setTimeout(() => {
      setIndex((i) => (i + 1) % images.length);
      nextDelayMs.current = intervalMs;
    }, nextDelayMs.current);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, index, images.length, intervalMs]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    // Body'de overflow:hidden mobil Safari'de arkadaki sayfanın "rubber-band" kaydırmasını
    // her zaman engellemiyor — bu yüzden backdrop üzerindeki touchmove'u da ayrıca durduruyoruz.
    function onTouchMove(e: TouchEvent) {
      if (!dialogRef.current?.contains(e.target as Node)) e.preventDefault();
    }
    document.addEventListener("keydown", onKey);
    document.addEventListener("touchmove", onTouchMove, { passive: false });
    // Sayfanın gerçek kaydırma elementi <html> (globals.css'de overflow-y: auto) — sadece
    // body'yi kilitlemek yetmiyor, documentElement'i de kilitlememiz gerekiyor.
    const prevBodyOverflow = document.body.style.overflow;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("touchmove", onTouchMove);
      document.body.style.overflow = prevBodyOverflow;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };
  }, [open]);

  if (!open || images.length === 0) return null;

  function goTo(next: number) {
    setIndex((next + images.length) % images.length);
  }

  function handlePointerDown(e: ReactPointerEvent) {
    if (images.length < 2) return;
    startX.current = e.clientX;
    swiping.current = false;
  }

  function handlePointerMove(e: ReactPointerEvent) {
    if (startX.current === null) return;
    if (Math.abs(e.clientX - startX.current) > 10) swiping.current = true;
  }

  function handlePointerUp(e: ReactPointerEvent) {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > SWIPE_THRESHOLD) {
      nextDelayMs.current = MANUAL_SWIPE_PAUSE_MS;
      goTo(dx < 0 ? index + 1 : index - 1);
    }
  }

  return createPortal(
    <div className="animate-fade-in fixed inset-0 z-[110] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm sm:p-8">
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Banner"
        className="animate-float-in flex h-[90vh] max-h-[calc(100vh-2rem)] w-full max-w-md flex-col gap-3 outline-none"
        // Mobil tarayıcılarda adres çubuğu yüzünden 100vh gerçek görünür alandan büyük olabiliyor
        // ("dvh" desteklenmeyen tarayıcılarda bu satır geçersiz sayılıp yukarıdaki vh sınıfı geçerli kalır).
        style={{ height: "90dvh", maxHeight: "calc(100dvh - 2rem)" }}
      >
        <button
          onClick={() => setOpen(false)}
          aria-label={closeLabel}
          className="flex size-9 shrink-0 items-center justify-center self-end rounded-full border border-white/30 bg-black/40 text-white backdrop-blur"
        >
          <X size={18} />
        </button>

        <div
          className="relative min-h-0 flex-1 overflow-hidden rounded-3xl border border-white/10 shadow-2xl"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        >
          {images.map((src, i) => (
            <div
              key={src + i}
              aria-hidden={i !== index}
              className="absolute inset-0 transition-opacity duration-700"
              style={{ opacity: i === index ? 1 : 0, pointerEvents: i === index ? "auto" : "none" }}
            >
              <Slide src={src} />
            </div>
          ))}

          {images.length > 1 && (
            <div className="absolute bottom-3 left-1/2 z-10 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/40 px-2.5 py-1.5 backdrop-blur">
              {images.map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 rounded-full transition-all ${i === index ? "w-4 accent-gradient" : "w-1.5 bg-white/50"}`}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
