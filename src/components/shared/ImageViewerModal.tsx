"use client";

import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { useGlowDelay } from "@/lib/useGlowDelay";

export default function ImageViewerModal({
  src,
  onClose,
  glow = false,
  closeLabel = "Close",
}: {
  src: string;
  onClose: () => void;
  glow?: boolean;
  closeLabel?: string;
}) {
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef);
  const glowDelay = useGlowDelay();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  return createPortal(
    <div
      className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Görsel"
        className="animate-float-in flex max-h-[85vh] w-full max-w-lg flex-col gap-3 outline-none"
      >
        <button
          onClick={onClose}
          aria-label={closeLabel}
          className="flex size-9 items-center justify-center self-end rounded-full border border-white/30 bg-black/40 text-white backdrop-blur"
        >
          <X size={18} />
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          className={`max-h-[calc(85vh-3.5rem)] w-full rounded-2xl border border-transparent object-contain ${
            glow ? "shadow-[var(--shadow-glow)] animate-border-glow" : "shadow-lg"
          }`}
          style={glow ? { animationDelay: glowDelay } : undefined}
        />
      </div>
    </div>,
    document.body,
  );
}
