"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { MoreHorizontal } from "lucide-react";

export interface RowMenuItem {
  key: string;
  label: string;
  icon?: ReactNode;
  onSelect: () => void;
  /** Tehlikeli işlem: kırmızı ve diğerlerinden çizgiyle ayrılır (yanlışlıkla basmayı zorlaştırır). */
  danger?: boolean;
  hidden?: boolean;
}

/**
 * Satır işlemlerini tek bir "⋯" menüsüne toplar. Her madde simge + yazıdır (dokunmatik ekranda ipucu gerekmez);
 * silme gibi tehlikeli işlemler en altta, ayrı. Klavye: Enter/Space açar, oklar gezinir, Esc kapatır.
 */
export default function RowMenu({ items, label }: { items: RowMenuItem[]; label: string }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const visible = items.filter((i) => !i.hidden);
  const normal = visible.filter((i) => !i.danger);
  const danger = visible.filter((i) => i.danger);

  useEffect(() => {
    if (!open) return;
    function onDown(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        wrapRef.current?.querySelector<HTMLButtonElement>("button[aria-haspopup]")?.focus();
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const buttons = Array.from(wrapRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? []);
        if (buttons.length === 0) return;
        const index = buttons.findIndex((b) => b === document.activeElement);
        const next = e.key === "ArrowDown" ? (index + 1) % buttons.length : (index - 1 + buttons.length) % buttons.length;
        buttons[next].focus();
      }
    }
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    // Açılınca ilk maddeye odaklan.
    wrapRef.current?.querySelector<HTMLButtonElement>('[role="menuitem"]')?.focus();
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function renderItem(item: RowMenuItem) {
    return (
      <button
        key={item.key}
        role="menuitem"
        onClick={() => {
          setOpen(false);
          item.onSelect();
        }}
        className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted focus:bg-muted focus:outline-none ${
          item.danger ? "text-red-500" : ""
        }`}
      >
        {item.icon}
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
      </button>
    );
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={label}
        title={label}
        className="flex size-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <MoreHorizontal size={18} />
      </button>
      {open && (
        <div
          role="menu"
          aria-label={label}
          className="absolute right-0 top-full z-30 mt-1 min-w-[13rem] rounded-xl border border-border bg-card p-1 shadow-xl"
        >
          {normal.map(renderItem)}
          {normal.length > 0 && danger.length > 0 && <div className="my-1 border-t border-border" role="separator" />}
          {danger.map(renderItem)}
        </div>
      )}
    </div>
  );
}
