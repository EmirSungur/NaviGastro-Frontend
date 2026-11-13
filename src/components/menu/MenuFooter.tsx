import { isValidHttpUrl } from "@/lib/url";
import Image from "next/image";
import { Star, Phone, MapPin } from "lucide-react";
import BrandIcon from "@/components/shared/BrandIcon";
import type { SettingsPublic } from "@/lib/types";
import type { MenuText } from "@/lib/menu-i18n";
import type { useGlowDelay } from "@/lib/useGlowDelay";

interface MenuFooterProps {
  settings: SettingsPublic | null;
  t: MenuText;
  glowDelay: ReturnType<typeof useGlowDelay>;
  onOpenFeedback: () => void;
}

/** Menünün altındaki kart: değerlendirme düğmesi, sosyal medya, telefon ve adres. */
export default function MenuFooter({ settings, t, glowDelay, onOpenFeedback }: MenuFooterProps) {
  return (
  <footer className="mt-12 flex flex-col items-center gap-5 pb-4 text-center">
    {(() => {
      const feedbackByEmail = settings?.feedbackByEmail === true;
      const hasReview = feedbackByEmail || isValidHttpUrl(settings?.googleReviewUrl);
      const hasInstagram = isValidHttpUrl(settings?.instagramUrl);
      const hasTiktok = isValidHttpUrl(settings?.tiktokUrl);
      const hasX = isValidHttpUrl(settings?.xUrl);
      const hasFacebook = isValidHttpUrl(settings?.facebookUrl);
      const hasSocial = hasInstagram || hasTiktok || hasX || hasFacebook;
      const hasLocation = isValidHttpUrl(settings?.locationUrl);
      const hasContact = !!settings?.contactPhone || !!settings?.contactPhone2 || !!settings?.contactAddress || hasLocation;
      if (!hasReview && !hasSocial && !hasContact) return null;
      return (
        <div
          className={`flex w-full max-w-sm flex-col items-center gap-5 rounded-3xl border border-border bg-card p-6 shadow-sm transition-shadow duration-300 hover:shadow-[var(--shadow-glow)] ${
            settings?.cardGlow ? "animate-border-glow" : ""
          }`}
          style={settings?.cardGlow ? { animationDelay: glowDelay } : undefined}
        >
          {hasReview &&
            (feedbackByEmail ? (
              <button
                type="button"
                onClick={() => onOpenFeedback()}
                className="flex items-center gap-2 rounded-full accent-gradient px-5 py-2.5 text-sm font-semibold text-accent-foreground shadow-[var(--shadow-glow)] transition-transform hover:scale-[1.03]"
              >
                <Star size={15} />
                {t.reviewCta}
              </button>
            ) : (
              <a
                href={settings!.googleReviewUrl!}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 rounded-full accent-gradient px-5 py-2.5 text-sm font-semibold text-accent-foreground shadow-[var(--shadow-glow)] transition-transform hover:scale-[1.03]"
              >
                <Star size={15} />
                {t.reviewCta}
              </a>
            ))}

          {hasSocial && (
            <div className="flex items-center justify-center gap-3">
              {hasInstagram && (
                <a
                  href={settings!.instagramUrl!}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Instagram"
                  className="flex size-11 items-center justify-center rounded-full bg-muted text-foreground/80 transition-all hover:-translate-y-0.5 hover:text-accent hover:shadow-[var(--shadow-glow)]"
                >
                  <BrandIcon name="instagram" />
                </a>
              )}
              {hasTiktok && (
                <a
                  href={settings!.tiktokUrl!}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="TikTok"
                  className="flex size-11 items-center justify-center rounded-full bg-muted text-foreground/80 transition-all hover:-translate-y-0.5 hover:text-accent hover:shadow-[var(--shadow-glow)]"
                >
                  <BrandIcon name="tiktok" />
                </a>
              )}
              {hasX && (
                <a
                  href={settings!.xUrl!}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X"
                  className="flex size-11 items-center justify-center rounded-full bg-muted text-foreground/80 transition-all hover:-translate-y-0.5 hover:text-accent hover:shadow-[var(--shadow-glow)]"
                >
                  <BrandIcon name="x" />
                </a>
              )}
              {hasFacebook && (
                <a
                  href={settings!.facebookUrl!}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  className="flex size-11 items-center justify-center rounded-full bg-muted text-foreground/80 transition-all hover:-translate-y-0.5 hover:text-accent hover:shadow-[var(--shadow-glow)]"
                >
                  <BrandIcon name="facebook" />
                </a>
              )}
            </div>
          )}

          {hasContact && (
            <div className={`flex w-full flex-col gap-0.5 ${hasReview || hasSocial ? "border-t border-border pt-5" : ""}`}>
              {settings?.contactPhone && (
                <a
                  href={`tel:${settings.contactPhone}`}
                  className="flex items-center gap-2.5 rounded-xl px-2 py-1 text-sm font-medium transition-colors hover:bg-muted"
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-accent">
                    <Phone size={13} />
                  </span>
                  {settings.contactPhone}
                </a>
              )}
              {settings?.contactPhone2 && (
                <a
                  href={`tel:${settings.contactPhone2}`}
                  className="flex items-center gap-2.5 rounded-xl px-2 py-1 text-sm font-medium transition-colors hover:bg-muted"
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-accent">
                    <Phone size={13} />
                  </span>
                  {settings.contactPhone2}
                </a>
              )}
              {settings?.contactAddress && (
                <div className="flex items-center gap-2.5 px-2 py-1 text-left text-sm text-muted-foreground">
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-accent">
                    <MapPin size={13} />
                  </span>
                  {settings.contactAddress}
                </div>
              )}
              {hasLocation && (
                <a
                  href={settings!.locationUrl!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 flex items-center justify-center gap-2 rounded-xl border border-accent/40 px-4 py-2 text-sm font-semibold text-accent transition-colors hover:bg-accent/10"
                >
                  <MapPin size={15} />
                  {t.directions}
                </a>
              )}
            </div>
          )}
        </div>
      );
    })()}

    <span className="flex items-center gap-2 text-base text-muted-foreground">
      <Image src="/brand-logo.png" alt="" width={20} height={20} className="size-5 rounded-full object-cover" />
      {t.poweredBy}
    </span>
  </footer>
  );
}
