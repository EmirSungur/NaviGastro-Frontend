"use client";

import { apiErrorText } from "@/lib/api-error-text";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { QRCodeCanvas } from "qrcode.react";
import * as settingsService from "@/services/settingsService";
import type { Settings } from "@/lib/types";
import { Download, UtensilsCrossed, RefreshCw } from "lucide-react";
import { useRestaurant } from "@/lib/restaurant-context";
import { useAdminLang } from "@/lib/admin-i18n";

const QR_SIZE = 220;
const LOGO_SIZE = 64;
const LOGO_PLATE_SIZE = 66;
const DOWNLOAD_PADDING = 32;

function roundedRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, radius: number) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + size, y, x + size, y + size, radius);
  ctx.arcTo(x + size, y + size, x, y + size, radius);
  ctx.arcTo(x, y + size, x, y, radius);
  ctx.arcTo(x, y, x + size, y, radius);
  ctx.closePath();
}

export default function QrClient({ settings: initialSettings }: { settings: Settings | null }) {
  const restaurant = useRestaurant();
  const { t } = useAdminLang();
  const [settings, setSettings] = useState(initialSettings);
  const [origin, setOrigin] = useState("");
  const [regenerating, setRegenerating] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- window.location is only available after mount (SSR-safe)
    setOrigin(window.location.origin);
  }, []);

  const url = origin ? `${origin}/${restaurant.slug}/menu${settings?.qrToken ? `?t=${settings.qrToken}` : ""}` : "";

  // qrcode.react'in kendi logo çizimi çıplak bırakıyor (QR modülleriyle direkt bitişik,
  // dengesiz görünüyor) — bunun yerine ekranda yuvarlak köşeli beyaz bir "plaka" ve logoyu
  // QR canvas'ının üzerine ayrı bir HTML katmanı olarak koyuyoruz. QRCodeCanvas her
  // render'da kendi canvas'ını yeniden çizdiğinden, canvas'ın üzerine doğrudan çizim
  // yapmak yarış durumuna yol açıyordu (bazen canvas yeniden çizilip üstündeki logo siliniyordu).
  // İndirilen dosyaya plaka+logo, handleDownload() içinde ayrıca çiziliyor.
  function loadLogoImage(logoUrl: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = logoUrl;
    });
  }

  // Yenileme kuralı (ayda 1 kez) backend'de; burada yalnızca backend'in söylediği sonuç ve tarih gösterilir.
  const canRegenerate = settings?.qrCanRegenerate ?? false;
  const daysLeft = (() => {
    if (!settings?.qrNextRegenerationAt) return 0;
    const nextAllowed = new Date(settings.qrNextRegenerationAt).getTime();
    // eslint-disable-next-line react-hooks/purity -- kalan gün sayısı anlık saate bağlı, kasıtlı
    return Math.max(0, Math.ceil((nextAllowed - Date.now()) / (24 * 60 * 60 * 1000)));
  })();

  async function handleDownload() {
    const canvas = canvasWrapRef.current?.querySelector("canvas");
    if (!canvas) return;
    const filename = `${(settings?.name ?? "menu").replace(/\s+/g, "-").toLowerCase()}-qr.png`;

    // Ekrandaki beyaz kenar boşluğu indirilen dosyaya dahil değildi — QR taramada
    // güvenli bir "sessiz bölge" bırakması ve baskıda kenara yapışık durmaması için
    // dışa aktarırken de aynı boşluğu ekliyoruz.
    const padded = document.createElement("canvas");
    padded.width = canvas.width + DOWNLOAD_PADDING * 2;
    padded.height = canvas.height + DOWNLOAD_PADDING * 2;
    const pctx = padded.getContext("2d");
    if (!pctx) return;
    pctx.fillStyle = "#ffffff";
    pctx.fillRect(0, 0, padded.width, padded.height);
    pctx.drawImage(canvas, DOWNLOAD_PADDING, DOWNLOAD_PADDING);

    if (settings?.logoUrl) {
      try {
        const img = await loadLogoImage(settings.logoUrl);
        const scale = canvas.width / QR_SIZE;
        const plate = LOGO_PLATE_SIZE * scale;
        const logo = LOGO_SIZE * scale;
        const center = DOWNLOAD_PADDING + canvas.width / 2;

        roundedRectPath(pctx, center - plate / 2, center - plate / 2, plate, plate * 0.28);
        pctx.fillStyle = "#ffffff";
        pctx.fill();

        pctx.save();
        roundedRectPath(pctx, center - logo / 2, center - logo / 2, logo, logo * 0.28);
        pctx.clip();
        pctx.drawImage(img, center - logo / 2, center - logo / 2, logo, logo);
        pctx.restore();
      } catch {
        // Logo yüklenemezse, logosuz QR indirmeye devam et.
      }
    }

    padded.toBlob(async (blob) => {
      if (!blob) return;

      // iOS Safari, <a download> ile tetiklenen otomatik indirmeyi desteklemiyor —
      // görseli yeni sekmede açıp kaydetmiyor. Dosya paylaşımını destekleyen
      // cihazlarda (iPhone dahil) native paylaşım menüsünden "Resme Kaydet" ile
      // Fotoğraflar'a kaydedilebiliyor; desteklenmiyorsa normal indirmeye düşülür.
      const file = new File([blob], filename, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file] });
          return;
        } catch {
          // Kullanıcı paylaşımı iptal etti — aşağıdaki normal indirmeye düş.
        }
      }

      const link = document.createElement("a");
      link.download = filename;
      link.href = URL.createObjectURL(blob);
      link.click();
      URL.revokeObjectURL(link.href);
    }, "image/png");
  }

  async function handleRegenerate() {
    if (!password.trim()) return;
    setRegenerating(true);
    setError(null);
    try {
      const updated = await settingsService.regenerateQrToken(restaurant.slug, password);
      setSettings(updated);
    } catch (err) {
      setRegenerating(false);
      setError(t("qr_regenerate_failed") + ": " + apiErrorText(err, t));
      return;
    }
    setRegenerating(false);
    setConfirming(false);
    setPassword("");
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-bold tracking-tight">{t("qr_title")}</h1>
        <p className="text-sm text-muted-foreground">{t("qr_hint")}</p>
      </div>

      <div className="flex flex-col items-center gap-5 rounded-2xl border border-border bg-card p-8">
        <div ref={canvasWrapRef} className="relative rounded-2xl border border-border bg-white p-5">
          {url && <QRCodeCanvas value={url} size={QR_SIZE} level="H" />}
          {settings?.logoUrl && (
            <div
              className="absolute flex items-center justify-center rounded-[28%] bg-white shadow-sm"
              style={{
                width: LOGO_PLATE_SIZE,
                height: LOGO_PLATE_SIZE,
                top: "50%",
                left: "50%",
                transform: "translate(-50%, -50%)",
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- kullanıcı yüklediği harici görsel, next/image optimizasyonu gerekmiyor */}
              <img
                src={settings.logoUrl}
                alt=""
                className="size-full rounded-[28%] object-cover"
                style={{ width: LOGO_SIZE, height: LOGO_SIZE, margin: "auto" }}
              />
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 text-center">
          <div className="flex size-8 items-center justify-center rounded-full accent-gradient text-accent-foreground">
            <UtensilsCrossed size={16} />
          </div>
          <p className="font-semibold">{settings?.name ?? t("qr_your_restaurant")}</p>
        </div>

        <p className="break-all text-sm text-muted-foreground">{url}</p>

        {error && <p className="text-sm text-red-600">{error}</p>}

        <div className="flex flex-wrap justify-center gap-2">
          <button
            onClick={handleDownload}
            className="flex items-center gap-2 self-start rounded-lg accent-gradient px-4 py-2.5 text-sm font-semibold text-accent-foreground hover:opacity-90"
          >
            <Download size={16} /> {t("qr_download_png")}
          </button>

          {confirming ? (
            <div className="flex flex-col items-stretch gap-2 rounded-lg border border-red-500/40 bg-red-500/10 p-3">
              <span className="text-xs text-red-400">{t("qr_regenerate_confirm_text")}</span>
              <label className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground">{t("qr_regenerate_password_label")}</span>
                {/* type="password" olduğu sürece tarayıcı dokunulduğu an kayıtlı şifreyi öneriyor —
                    okunaklılık/readonly gibi taktikler bunu engellemedi. Bunun yerine alanı
                    type="text" yapıp CSS ile (webkit-text-security) görsel olarak noktalarla
                    maskeliyoruz; tarayıcı artık bunu bir şifre alanı olarak tanımadığı için
                    kayıtlı şifre önerisi hiç çıkmıyor. */}
                <input
                  type="text"
                  inputMode="text"
                  name="qr-confirm-secret-field"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  data-lpignore="true"
                  data-1p-ignore="true"
                  data-bwignore="true"
                  data-form-type="other"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && password.trim() && handleRegenerate()}
                  placeholder={t("qr_regenerate_password_placeholder")}
                  style={{ WebkitTextSecurity: "disc", textSecurity: "disc" } as CSSProperties}
                  className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </label>
              <div className="flex gap-2">
                <button
                  onClick={handleRegenerate}
                  disabled={regenerating || !password.trim()}
                  className="flex-1 rounded-md bg-red-500 px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                >
                  {regenerating ? "..." : t("qr_regenerate_confirm_yes")}
                </button>
                <button
                  onClick={() => {
                    setConfirming(false);
                    setPassword("");
                    setError(null);
                  }}
                  className="rounded-md border border-border px-2.5 py-1.5 text-xs font-medium"
                >
                  {t("common_cancel")}
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => canRegenerate && setConfirming(true)}
              disabled={!canRegenerate}
              title={!canRegenerate ? t("qr_remaining_next_in_days").replace("{days}", String(daysLeft)) : undefined}
              className="flex items-center gap-2 rounded-lg border border-border px-4 py-2.5 text-sm font-medium hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"
            >
              <RefreshCw size={16} /> {t("qr_regenerate")}
            </button>
          )}
        </div>

        <p className="text-xs text-muted-foreground">
          {t("qr_remaining_this_month")}:{" "}
          <span className={canRegenerate ? "font-medium text-accent" : "font-medium text-red-500"}>
            {canRegenerate ? t("qr_remaining_available") : t("qr_remaining_used")}
          </span>
          {!canRegenerate && <> — {t("qr_remaining_next_in_days").replace("{days}", String(daysLeft))}</>}
        </p>
      </div>

      <div className="mt-4 rounded-xl border border-border bg-muted p-4 text-sm text-muted-foreground">{t("qr_tip")}</div>
    </div>
  );
}
