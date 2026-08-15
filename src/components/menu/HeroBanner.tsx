"use client";

import { useEffect, useRef, useState } from "react";
import ImageViewerModal from "@/components/shared/ImageViewerModal";

const SWIPE_THRESHOLD = 40;
const MANUAL_SWIPE_PAUSE_MS = 45000;

function BgSlide({ src }: { src: string }) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const loaded = loadedSrc === src;

  useEffect(() => {
    const img = new Image();
    img.onload = () => setLoadedSrc(src);
    img.src = src;
    if (img.complete) queueMicrotask(() => setLoadedSrc(src));
  }, [src]);

  return (
    <div className="relative h-full w-full overflow-hidden rounded-3xl">
      {!loaded && <div className="skeleton-shimmer absolute inset-0" />}
      <div
        className="h-full w-full bg-cover bg-center transition-opacity duration-500 [-webkit-touch-callout:none] [-webkit-user-drag:none]"
        style={{ backgroundImage: `url(${src})`, opacity: loaded ? 1 : 0 }}
      />
    </div>
  );
}

export default function HeroBanner({
  images,
  slideSeconds = 5,
  cardGlow = false,
  enlargeLabel = "Enlarge image",
  closeLabel = "Close",
}: {
  images: string[];
  slideSeconds?: number;
  cardGlow?: boolean;
  enlargeLabel?: string;
  closeLabel?: string;
}) {
  const intervalMs = Math.max(2, slideSeconds) * 1000;
  const [index, setIndex] = useState(0);
  const [viewingSrc, setViewingSrc] = useState<string | null>(null);
  const startX = useRef<number | null>(null);
  const swiped = useRef(false);
  // Kullanıcı elle kaydırdığında bir sonraki otomatik geçiş 45sn'ye uzatılır — banner'ı okuması
  // için zaman tanır. Elle müdahale olmadıkça normal süre (intervalMs) hep aynı kalır.
  const nextDelayMs = useRef(intervalMs);

  useEffect(() => {
    if (images.length < 2) return;
    const id = setTimeout(() => {
      setIndex((i) => (i + 1) % images.length);
      nextDelayMs.current = intervalMs;
    }, nextDelayMs.current);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, images.length, intervalMs]);

  if (images.length === 0) {
    return <div className="h-full w-full accent-gradient opacity-30" />;
  }

  function goTo(next: number) {
    setIndex((next + images.length) % images.length);
  }

  function handlePointerDown(e: React.PointerEvent) {
    if (images.length < 2) return;
    startX.current = e.clientX;
    swiped.current = false;
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (startX.current === null) return;
    if (Math.abs(e.clientX - startX.current) > 10) {
      swiped.current = true;
      e.preventDefault();
    }
  }

  function handlePointerUp(e: React.PointerEvent) {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > SWIPE_THRESHOLD) {
      swiped.current = true;
      nextDelayMs.current = MANUAL_SWIPE_PAUSE_MS;
      goTo(dx < 0 ? index + 1 : index - 1);
    }
  }

  function handleSlideClick(src: string) {
    if (swiped.current) {
      swiped.current = false;
      return;
    }
    setViewingSrc(src);
  }

  return (
    <div
      className="absolute inset-0 touch-pan-y"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
    >
      {images.map((src, i) => (
        <button
          key={src + i}
          type="button"
          aria-label={enlargeLabel}
          aria-hidden={i !== index}
          tabIndex={i === index ? 0 : -1}
          onClick={() => handleSlideClick(src)}
          className="absolute inset-0 block w-full cursor-zoom-in rounded-3xl transition-opacity duration-1000 [-webkit-touch-callout:none] active:!scale-100"
          style={{
            opacity: i === index ? 1 : 0,
            pointerEvents: i === index ? "auto" : "none",
            WebkitUserSelect: "none",
            userSelect: "none",
          }}
        >
          <BgSlide src={src} />
        </button>
      ))}
      {images.length > 1 && (
        <div className="absolute bottom-2 right-3 z-10 flex gap-1 rounded-full bg-black/40 px-2 py-1 backdrop-blur">
          {images.map((_, i) => (
            <span
              key={i}
              className={`h-1.5 rounded-full transition-all ${i === index ? "w-3 accent-gradient" : "w-1.5 bg-white/50"}`}
            />
          ))}
        </div>
      )}
      {viewingSrc && (
        <ImageViewerModal src={viewingSrc} onClose={() => setViewingSrc(null)} glow={cardGlow} closeLabel={closeLabel} />
      )}
    </div>
  );
}
