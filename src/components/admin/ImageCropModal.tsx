"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { X, Check, ZoomIn } from "lucide-react";
import { useFocusTrap } from "@/lib/useFocusTrap";

const MAX_CONTAINER_W = 320;

export default function ImageCropModal({
  source,
  aspect,
  roundedClassName = "rounded-xl",
  onCancel,
  onCropped,
}: {
  source: File | string;
  aspect: number;
  /** Önizlemenin köşe yuvarlaklığı — görselin son kullanılacağı yerdekiyle eşleşmeli. */
  roundedClassName?: string;
  onCancel: () => void;
  onCropped: (blob: Blob) => void;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  useFocusTrap(dialogRef);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onCancel]);
  const [CONTAINER_W, setContainerW] = useState(MAX_CONTAINER_W);
  const containerH = Math.round(CONTAINER_W / aspect);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgUrl, setImgUrl] = useState<string | null>(null);
  const [isRemote, setIsRemote] = useState(false);
  const [natural, setNatural] = useState<{ w: number; h: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const dragState = useRef<{ startX: number; startY: number; offX: number; offY: number } | null>(null);

  useLayoutEffect(() => {
    function measure() {
      if (wrapRef.current) {
        setContainerW(Math.min(MAX_CONTAINER_W, wrapRef.current.clientWidth));
      }
    }
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  useEffect(() => {
    if (typeof source === "string") {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- deriving object-URL lifecycle from a prop change requires an effect for cleanup
      setIsRemote(true);
      setImgUrl(source);
      return;
    }
    setIsRemote(false);
    const url = URL.createObjectURL(source);
    setImgUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [source]);

  function baseScale(iw: number, ih: number) {
    return Math.max(CONTAINER_W / iw, containerH / ih);
  }

  function clampOffset(x: number, y: number, iw: number, ih: number, z: number) {
    const scale = baseScale(iw, ih) * z;
    const dispW = iw * scale;
    const dispH = ih * scale;
    const minX = CONTAINER_W - dispW;
    const minY = containerH - dispH;
    return { x: Math.min(0, Math.max(minX, x)), y: Math.min(0, Math.max(minY, y)) };
  }

  function centerImage(iw: number, ih: number) {
    const scale = baseScale(iw, ih);
    setOffset({ x: (CONTAINER_W - iw * scale) / 2, y: (containerH - ih * scale) / 2 });
  }

  function handleImgLoad() {
    const img = imgRef.current;
    if (!img) return;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;
    setNatural({ w: iw, h: ih });
    setZoom(1);
    centerImage(iw, ih);
  }

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- recentering after a container resize is a legitimate external-size sync
    if (natural) centerImage(natural.w, natural.h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [CONTAINER_W]);

  function handlePointerDown(e: React.PointerEvent) {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    dragState.current = { startX: e.clientX, startY: e.clientY, offX: offset.x, offY: offset.y };
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!dragState.current || !natural) return;
    const dx = e.clientX - dragState.current.startX;
    const dy = e.clientY - dragState.current.startY;
    const next = clampOffset(dragState.current.offX + dx, dragState.current.offY + dy, natural.w, natural.h, zoom);
    setOffset(next);
  }

  function handlePointerUp() {
    dragState.current = null;
  }

  function handleZoomChange(newZoom: number) {
    if (!natural) return;
    const oldScale = baseScale(natural.w, natural.h) * zoom;
    const newScale = baseScale(natural.w, natural.h) * newZoom;
    const cx = CONTAINER_W / 2;
    const cy = containerH / 2;
    // Keep the image point currently under the viewport center fixed while zooming.
    const imgPointX = (cx - offset.x) / oldScale;
    const imgPointY = (cy - offset.y) / oldScale;
    const nextX = cx - imgPointX * newScale;
    const nextY = cy - imgPointY * newScale;

    setZoom(newZoom);
    setOffset(clampOffset(nextX, nextY, natural.w, natural.h, newZoom));
  }

  function handleConfirm() {
    if (!natural || !imgRef.current) return;
    const outW = 800;
    const outH = Math.round(outW / aspect);
    const ratio = outW / CONTAINER_W;
    const scale = baseScale(natural.w, natural.h) * zoom;

    const canvas = document.createElement("canvas");
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.drawImage(
      imgRef.current,
      offset.x * ratio,
      offset.y * ratio,
      natural.w * scale * ratio,
      natural.h * scale * ratio,
    );

    canvas.toBlob((blob) => {
      if (blob) onCropped(blob);
    }, "image/jpeg", 0.9);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label="Görseli Kırp"
        className="flex max-h-[94dvh] w-full max-w-sm flex-col gap-4 overflow-y-auto rounded-2xl border border-border bg-card p-4 outline-none"
      >
        <div className="flex items-center justify-between">
          <h3 className="font-semibold">Görseli Kırp</h3>
          <button onClick={onCancel} aria-label="Kapat" className="text-muted-foreground">
            <X size={18} />
          </button>
        </div>

        <div ref={wrapRef} className="mx-auto w-full" style={{ maxWidth: MAX_CONTAINER_W }}>
        <div
          className={`relative mx-auto touch-none select-none overflow-hidden border border-border bg-muted ${roundedClassName}`}
          style={{ width: CONTAINER_W, height: containerH }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
        >
          {imgUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              ref={imgRef}
              src={imgUrl}
              alt=""
              draggable={false}
              crossOrigin={isRemote ? "anonymous" : undefined}
              onLoad={handleImgLoad}
              className="absolute left-0 top-0 max-w-none cursor-grab active:cursor-grabbing"
              style={
                natural
                  ? {
                      width: natural.w * baseScale(natural.w, natural.h) * zoom,
                      height: natural.h * baseScale(natural.w, natural.h) * zoom,
                      transform: `translate(${offset.x}px, ${offset.y}px)`,
                    }
                  : undefined
              }
            />
          )}
        </div>
        </div>

        <div className="flex items-center gap-2">
          <ZoomIn size={16} className="text-muted-foreground" />
          <input
            type="range"
            min={1}
            max={3}
            step={0.01}
            value={zoom}
            onChange={(e) => handleZoomChange(parseFloat(e.target.value))}
            className="flex-1 accent-accent"
          />
        </div>

        <div className="flex gap-2">
          <button
            onClick={handleConfirm}
            className="flex flex-1 items-center justify-center gap-2 rounded-lg accent-gradient px-4 py-2.5 text-sm font-semibold text-accent-foreground"
          >
            <Check size={16} /> Kırp ve Kullan
          </button>
          <button onClick={onCancel} className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium">
            Vazgeç
          </button>
        </div>
      </div>
    </div>
  );
}
