"use client";

import { useEffect, useRef, useState } from "react";
import { QRCodeCanvas } from "qrcode.react";
import { createClient } from "@/lib/supabase/client";
import type { Settings } from "@/lib/types";
import { Download, UtensilsCrossed, RefreshCw } from "lucide-react";
import { useRestaurant } from "@/lib/restaurant-context";

export default function QrClient({ settings: initialSettings }: { settings: Settings | null }) {
  const supabase = createClient();
  const restaurant = useRestaurant();
  const [settings, setSettings] = useState(initialSettings);
  const [origin, setOrigin] = useState("");
  const [regenerating, setRegenerating] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- window.location is only available after mount (SSR-safe)
    setOrigin(window.location.origin);
  }, []);

  const url = origin ? `${origin}/menu/${restaurant.slug}${settings?.qr_token ? `?t=${settings.qr_token}` : ""}` : "";

  function handleDownload() {
    const canvas = canvasWrapRef.current?.querySelector("canvas");
    if (!canvas) return;
    const link = document.createElement("a");
    link.download = `${(settings?.name ?? "menu").replace(/\s+/g, "-").toLowerCase()}-qr.png`;
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  async function handleRegenerate() {
    setRegenerating(true);
    setError(null);
    const newToken = crypto.randomUUID();
    const { data, error: err } = await supabase
      .from("settings")
      .update({ qr_token: newToken })
      .eq("restaurant_id", restaurant.id)
      .select()
      .single();
    setRegenerating(false);
    if (err) {
      setError("QR kod yenilenemedi: " + err.message);
      return;
    }
    if (data) setSettings(data as Settings);
    setConfirming(false);
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">QR Kod</h1>
        <p className="text-sm text-muted-foreground">
          Bu QR kodu yazdırıp masalara yerleştirin. Müşteriler okuttuğunda menünüz açılır.
        </p>
      </div>

      <div className="flex flex-col items-center gap-5 rounded-2xl border border-border bg-card p-8">
        <div ref={canvasWrapRef} className="rounded-2xl border border-border bg-white p-5">
          {url && <QRCodeCanvas value={url} size={220} level="M" />}
        </div>

        <div className="flex items-center gap-2 text-center">
          <div className="flex size-8 items-center justify-center rounded-full accent-gradient text-accent-foreground">
            <UtensilsCrossed size={16} />
          </div>
          <p className="font-semibold">{settings?.name ?? "Restoranınız"}</p>
        </div>

        <p className="break-all text-sm text-muted-foreground">{url}</p>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex flex-wrap justify-center gap-2">
          <button
            onClick={handleDownload}
            className="flex items-center gap-2 rounded-lg accent-gradient px-4 py-2.5 text-sm font-semibold text-accent-foreground hover:opacity-90"
          >
            <Download size={16} /> PNG olarak indir
          </button>

          {confirming ? (
            <div className="flex items-center gap-2 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2">
              <span className="text-xs text-red-400">Eski QR kodlar geçersiz olacak, emin misiniz?</span>
              <button
                onClick={handleRegenerate}
                disabled={regenerating}
                className="rounded-md bg-red-500 px-2.5 py-1 text-xs font-semibold text-white disabled:opacity-50"
              >
                {regenerating ? "..." : "Evet, yenile"}
              </button>
              <button
                onClick={() => setConfirming(false)}
                className="rounded-md border border-border px-2.5 py-1 text-xs font-medium"
              >
                Vazgeç
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirming(true)}
              className="flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted"
            >
              <RefreshCw size={16} /> Yeni QR Kodu Oluştur
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 rounded-xl border border-border bg-muted p-4 text-sm text-muted-foreground">
        İpucu: QR kodu masa numarasıyla birlikte yazdırıp lamine ettirirseniz daha uzun ömürlü olur.
        &quot;Yeni QR Kodu Oluştur&quot; butonu, menü linkinin sürüm numarasını değiştirerek eski basılı QR
        kodlarını geçersiz kılar (ör. menüyü yeniledikten sonra eski kağıtları devre dışı bırakmak için
        kullanışlıdır). Bu bir güvenlik önlemi değildir — linki gören/fotoğraflayan herkes menüye erişebilir,
        çünkü menü zaten herkese açık bir sayfadır.
      </div>
    </div>
  );
}
