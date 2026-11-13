import { Plus, Trash2 } from "lucide-react";
import { MAX_REASONS, REASON_CATEGORIES, REASON_CATEGORY_LABEL_KEYS, nextReasonKey } from "./settingsConstants";
import { useAdminLang } from "@/lib/admin-i18n";
import type { SettingsForm } from "./useSettingsForm";

export default function ContactTab({ form, active }: { form: SettingsForm; active: boolean }) {
  const { t } = useAdminLang();
  const {
    googleReviewUrl,
    setGoogleReviewUrl,
    feedbackByEmail,
    setFeedbackByEmail,
    feedbackEmail,
    setFeedbackEmail,
    feedbackReasons,
    setFeedbackReasons,
    instagramUrl,
    setInstagramUrl,
    tiktokUrl,
    setTiktokUrl,
    xUrl,
    setXUrl,
    facebookUrl,
    setFacebookUrl,
    contactPhone,
    setContactPhone,
    contactPhone2,
    setContactPhone2,
    contactAddress,
    setContactAddress,
    locationUrl,
    setLocationUrl,
  } = form;
  return (
    <div role="tabpanel" id="settings-panel-contact" aria-labelledby="settings-tab-contact" className={active ? "contents" : "hidden"}>
    <div className="flex flex-col gap-3">
      <div className="rounded-xl border border-border bg-muted p-3">
        <p className="mb-2 text-sm font-semibold">{t("settings_feedback_title")}</p>
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium">{t("settings_feedback_switch")}</p>
          <button
            type="button"
            onClick={() => setFeedbackByEmail((v) => !v)}
            role="switch"
            aria-checked={feedbackByEmail}
            aria-label={t("settings_feedback_switch")}
            className={`switch-track shrink-0 ${feedbackByEmail ? "switch-track-on" : ""}`}
          >
            <span className="switch-knob" />
          </button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {feedbackByEmail ? t("settings_feedback_on_hint") : t("settings_feedback_off_hint")}
        </p>
        {feedbackByEmail && (
          <div className="mt-3">
            <label className="mb-1 block text-sm font-medium">{t("settings_feedback_email")}</label>
            <input
              type="email"
              value={feedbackEmail}
              onChange={(e) => setFeedbackEmail(e.target.value)}
              placeholder="yonetici@ornek.com"
              className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
            />
          </div>
        )}
        {feedbackByEmail && (
          <div className="mt-3 flex flex-col gap-2">
            <p className="text-sm font-medium">{t("settings_feedback_reasons_title")}</p>
            <p className="text-xs text-muted-foreground">{t("settings_feedback_reasons_hint")}</p>
            {REASON_CATEGORIES.map((category) => (
              <div key={category} className="flex flex-col gap-2">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t(REASON_CATEGORY_LABEL_KEYS[category])}
                </p>
            {feedbackReasons.filter((r) => r.category === category).map((reason) => (
              <div key={reason.key} className="rounded-lg border border-border bg-background p-2">
                <div className="flex items-center gap-2">
                  <input
                    value={reason.name.tr ?? ""}
                    maxLength={60}
                    onChange={(e) =>
                      setFeedbackReasons((list) =>
                        list.map((r) => (r.key === reason.key ? { ...r, name: { ...r.name, tr: e.target.value } } : r)),
                      )
                    }
                    placeholder={t("settings_feedback_reason_placeholder")}
                    className="w-full min-w-0 rounded-md border border-border bg-card px-2.5 py-1.5 text-sm outline-none ring-accent/30 focus:ring-2"
                  />
                  <button
                    type="button"
                    onClick={() => setFeedbackReasons((list) => list.filter((r) => r.key !== reason.key))}
                    aria-label={t("settings_feedback_reason_remove")}
                    title={t("settings_feedback_reason_remove")}
                    className="shrink-0 rounded-md p-1.5 text-red-500 hover:bg-red-500/10"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
                <details className="mt-1.5">
                  <summary className="cursor-pointer text-xs text-muted-foreground">{t("settings_feedback_translations")}</summary>
                  <div className="mt-1.5 grid gap-1.5">
                    {(["en", "ru", "de"] as const).map((lang) => (
                      <input
                        key={lang}
                        value={reason.name[lang] ?? ""}
                        maxLength={60}
                        onChange={(e) =>
                          setFeedbackReasons((list) =>
                            list.map((r) => (r.key === reason.key ? { ...r, name: { ...r.name, [lang]: e.target.value } } : r)),
                          )
                        }
                        placeholder={lang.toUpperCase()}
                        className="w-full min-w-0 rounded-md border border-border bg-card px-2.5 py-1.5 text-sm outline-none ring-accent/30 focus:ring-2"
                      />
                    ))}
                  </div>
                </details>
              </div>
            ))}
                {feedbackReasons.length < MAX_REASONS && (
                  <button
                    type="button"
                    onClick={() =>
                      setFeedbackReasons((list) => [
                        ...list,
                        { key: nextReasonKey(), id: "", category, name: { tr: "" } },
                      ])
                    }
                    className="flex items-center justify-center gap-1.5 rounded-lg border border-dashed border-border px-3 py-2 text-sm font-medium text-muted-foreground hover:border-accent/50 hover:text-foreground"
                  >
                    <Plus size={15} /> {t("settings_feedback_reason_add")}
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
      <div className={feedbackByEmail ? "opacity-50" : ""}>
        <label className="mb-1 block text-sm font-medium">{t("settings_google_review_link")}</label>
        <input
          value={googleReviewUrl}
          onChange={(e) => setGoogleReviewUrl(e.target.value)}
          placeholder="https://g.page/r/..."
          disabled={feedbackByEmail}
          className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">{t("settings_instagram_link")}</label>
        <input
          value={instagramUrl}
          onChange={(e) => setInstagramUrl(e.target.value)}
          placeholder="https://instagram.com/..."
          className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">{t("settings_tiktok_link")}</label>
        <input
          value={tiktokUrl}
          onChange={(e) => setTiktokUrl(e.target.value)}
          placeholder="https://tiktok.com/@..."
          className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">{t("settings_x_link")}</label>
        <input
          value={xUrl}
          onChange={(e) => setXUrl(e.target.value)}
          placeholder="https://x.com/..."
          className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">{t("settings_facebook_link")}</label>
        <input
          value={facebookUrl}
          onChange={(e) => setFacebookUrl(e.target.value)}
          placeholder="https://facebook.com/..."
          className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
        />
      </div>
      <p className="text-xs text-muted-foreground">{t("settings_social_hint")}</p>
    </div>

    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-sm font-medium">{t("settings_phone")}</label>
          <input
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            placeholder="+90 5xx xxx xx xx"
            className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium">{t("settings_phone2")}</label>
          <input
            value={contactPhone2}
            onChange={(e) => setContactPhone2(e.target.value)}
            placeholder="+90 5xx xxx xx xx"
            className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
          />
        </div>
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">{t("settings_address")}</label>
        <input
          value={contactAddress}
          onChange={(e) => setContactAddress(e.target.value)}
          placeholder={t("settings_address_placeholder")}
          className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
        />
      </div>
      <div>
        <label className="mb-1 block text-sm font-medium">{t("settings_location_link")}</label>
        <input
          value={locationUrl}
          onChange={(e) => setLocationUrl(e.target.value)}
          placeholder="https://maps.google.com/..."
          className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
        />
      </div>
      <p className="text-xs text-muted-foreground">{t("settings_contact_hint")}</p>
    </div>
    </div>
  );
}
