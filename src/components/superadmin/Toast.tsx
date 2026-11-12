"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { CheckCircle2, CircleAlert, X } from "lucide-react";
import { useAdminLang } from "@/lib/admin-i18n";

type Kind = "success" | "error";

interface ToastItem {
  id: number;
  kind: Kind;
  text: string;
}

interface ToastApi {
  success: (text: string) => void;
  error: (text: string) => void;
}

const ToastContext = createContext<ToastApi | null>(null);

let nextId = 1;

/** İşlem sonrası kısa geri bildirim: kaydedildi, silindi, hata oluştu. Kendiliğinden kaybolur. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const { t } = useAdminLang();
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => setItems((list) => list.filter((i) => i.id !== id)), []);

  const push = useCallback(
    (kind: Kind, text: string) => {
      const id = nextId++;
      setItems((list) => [...list.slice(-3), { id, kind, text }]);
      // Hatalar daha uzun kalır: okumaya zaman ver.
      setTimeout(() => dismiss(id), kind === "error" ? 9000 : 4500);
    },
    [dismiss],
  );

  const api = useMemo<ToastApi>(
    () => ({ success: (text) => push("success", text), error: (text) => push("error", text) }),
    [push],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        className="pointer-events-none fixed bottom-4 right-4 z-[60] flex w-[min(92vw,22rem)] flex-col gap-2"
        aria-live="polite"
      >
        {items.map((item) => (
          <div
            key={item.id}
            role={item.kind === "error" ? "alert" : "status"}
            className={`pointer-events-auto flex items-start gap-2.5 rounded-xl border bg-card p-3 text-sm shadow-xl ${
              item.kind === "error" ? "border-red-500/50" : "border-accent/40"
            }`}
          >
            {item.kind === "error" ? (
              <CircleAlert size={18} className="mt-0.5 shrink-0 text-red-500" />
            ) : (
              <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-accent" />
            )}
            <p className="min-w-0 flex-1 whitespace-pre-line break-words">{item.text}</p>
            <button
              onClick={() => dismiss(item.id)}
              className="shrink-0 text-muted-foreground hover:text-foreground"
              aria-label={t("sa_close")}
            >
              <X size={15} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

/** Sağlayıcı yoksa sessizce hiçbir şey yapmaz (bileşen tek başına da çalışır). */
export function useToast(): ToastApi {
  return useContext(ToastContext) ?? { success: () => {}, error: () => {} };
}
