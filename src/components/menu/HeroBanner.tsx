"use client";

import { useEffect, useRef, useState } from "react";
import ImageWithSkeleton from "./ImageWithSkeleton";
import ImageViewerModal from "@/components/shared/ImageViewerModal";

const SWIPE_THRESHOLD = 40;

export default function HeroBanner({
  images,
  slideSeconds = 5,
}: {
  images: string[];
  slideSeconds?: number;
}) {
  const intervalMs = Math.max(2, slideSeconds) * 1000;
  const [index, setIndex] = useState(0);
  const [viewingSrc, setViewingSrc] = useState<string | null>(null);
  const startX = useRef<number | null>(null);
  const swiped = useRef(false);

  useEffect(() => {
    if (images.length < 2) return;
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % images.length);
    }, intervalMs);
    return () => clearInterval(id);
  }, [images.length, intervalMs]);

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
    if (Math.abs(e.clientX - startX.current) > 10) swiped.current = true;
  }

  function handlePointerUp(e: React.PointerEvent) {
    if (startX.current === null) return;
    const dx = e.clientX - startX.current;
    startX.current = null;
    if (Math.abs(dx) > SWIPE_THRESHOLD) {
      swiped.current = true;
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
          aria-label="Görseli büyüt"
          aria-hidden={i !== index}
          tabIndex={i === index ? 0 : -1}
          onClick={() => handleSlideClick(src)}
          className="absolute inset-0 block w-full cursor-zoom-in transition-opacity duration-1000"
          style={{ opacity: i === index ? 1 : 0, pointerEvents: i === index ? "auto" : "none" }}
        >
          <ImageWithSkeleton
            src={src}
            alt=""
            fill
            priority={i === 0}
            sizes="100vw"
            wrapperClassName="h-full w-full"
            className="object-cover"
          />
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
      {viewingSrc && <ImageViewerModal src={viewingSrc} onClose={() => setViewingSrc(null)} />}
    </div>
  );
}
