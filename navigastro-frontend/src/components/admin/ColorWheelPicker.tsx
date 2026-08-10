"use client";

import { useCallback, useRef, useState } from "react";
import { X, Check } from "lucide-react";

function hsvToHex(h: number, s: number, v: number): string {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let [r, g, b] = [0, 0, 0];
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toHex = (n: number) =>
    Math.round((n + m) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function hexToHsv(hex: string): { h: number; s: number; v: number } {
  const clean = hex.replace("#", "");
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  const v = max;
  return { h, s: Number.isNaN(s) ? 0 : s, v };
}

export default function ColorWheelPicker({
  value,
  onChange,
  onClose,
}: {
  value: string;
  onChange: (hex: string) => void;
  onClose: () => void;
}) {
  const initial = hexToHsv(value || "#ef4444");
  const originalValue = useRef(value || "#ef4444").current;
  const [h, setH] = useState(initial.h);
  const [s, setS] = useState(initial.s);
  const [v, setV] = useState(initial.v);
  const [hexInput, setHexInput] = useState(value || "#ef4444");
  const wheelRef = useRef<HTMLDivElement>(null);
  const draggingWheel = useRef(false);

  const applyHsv = useCallback(
    (nextH: number, nextS: number, nextV: number) => {
      setH(nextH);
      setS(nextS);
      setV(nextV);
      const hex = hsvToHex(nextH, nextS, nextV);
      setHexInput(hex);
      onChange(hex);
    },
    [onChange],
  );

  function updateFromWheel(clientX: number, clientY: number) {
    const el = wheelRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const radius = rect.width / 2;
    const dist = Math.min(Math.sqrt(dx * dx + dy * dy), radius);
    let angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    if (angle < 0) angle += 360;
    applyHsv(angle, dist / radius, v);
  }

  function handleWheelPointerDown(e: React.PointerEvent) {
    draggingWheel.current = true;
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    updateFromWheel(e.clientX, e.clientY);
  }

  function handleWheelPointerMove(e: React.PointerEvent) {
    if (!draggingWheel.current) return;
    updateFromWheel(e.clientX, e.clientY);
  }

  function handleWheelPointerUp() {
    draggingWheel.current = false;
  }

  function handleHexSubmit(text: string) {
    setHexInput(text);
    if (/^#[0-9a-fA-F]{6}$/.test(text)) {
      const parsed = hexToHsv(text);
      setH(parsed.h);
      setS(parsed.s);
      setV(parsed.v);
      onChange(text);
    }
  }

  function handleCancel() {
    onChange(originalValue);
    onClose();
  }

  const knobAngleRad = (h * Math.PI) / 180;
  const knobRadiusPct = s * 50;
  const knobLeft = 50 + knobRadiusPct * Math.cos(knobAngleRad);
  const knobTop = 50 + knobRadiusPct * Math.sin(knobAngleRad);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleCancel();
      }}
    >
      <div className="flex w-56 max-w-full flex-col gap-3 rounded-2xl border border-border bg-card p-4 shadow-[var(--shadow-glow)]">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Renk Seç</span>
          <button
            type="button"
            onClick={handleCancel}
            aria-label="Kapat"
            className="rounded-md p-1 text-muted-foreground hover:bg-muted"
          >
            <X size={16} />
          </button>
        </div>

      <div
        ref={wheelRef}
        onPointerDown={handleWheelPointerDown}
        onPointerMove={handleWheelPointerMove}
        onPointerUp={handleWheelPointerUp}
        onPointerLeave={handleWheelPointerUp}
        className="relative size-40 shrink-0 cursor-crosshair touch-none self-center rounded-full"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, white 0%, rgba(255,255,255,0) 70%), conic-gradient(from 90deg, red 0deg, yellow 60deg, lime 120deg, cyan 180deg, blue 240deg, magenta 300deg, red 360deg)",
        }}
      >
        <span
          className="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-md"
          style={{ left: `${knobLeft}%`, top: `${knobTop}%`, background: hsvToHex(h, s, v) }}
        />
      </div>

      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(v * 100)}
        onChange={(e) => applyHsv(h, s, Number(e.target.value) / 100)}
        className="w-full accent-accent"
        style={{
          background: `linear-gradient(to right, black, ${hsvToHex(h, s, 1)})`,
        }}
      />

      <div className="flex items-center gap-2">
        <span className="size-8 shrink-0 rounded-lg border border-border" style={{ background: hsvToHex(h, s, v) }} />
        <input
          value={hexInput}
          onChange={(e) => handleHexSubmit(e.target.value)}
          className="w-full min-w-0 rounded-lg border border-border bg-background px-2 py-1.5 text-sm outline-none ring-accent/30 focus:ring-2"
        />
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={handleCancel}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg border border-border px-4 py-2 text-sm font-medium"
        >
          <X size={16} /> İptal
        </button>
        <button
          type="button"
          onClick={onClose}
          className="flex flex-1 items-center justify-center gap-2 rounded-lg accent-gradient px-4 py-2 text-sm font-semibold text-accent-foreground"
        >
          <Check size={16} /> Tamam
        </button>
      </div>
      </div>
    </div>
  );
}
