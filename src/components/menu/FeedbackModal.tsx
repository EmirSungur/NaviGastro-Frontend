"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import {
  Check,
  CheckCircle2,
  ConciergeBell,
  MessageSquareHeart,
  Star,
  Timer,
  User,
  Utensils,
  X,
} from "lucide-react";
import {
  lowCriteria,
  missingFeedbackField,
  needsReason,
  type FeedbackCriterion,
  type FeedbackMissing,
  type FeedbackRatings,
} from "@/lib/feedback";
import type { FeedbackReasonItem, Lang, StaffMember } from "@/lib/types";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { useGlowDelay } from "@/lib/useGlowDelay";
import { ApiError } from "@/services/apiClient";
import * as menuService from "@/services/menuService";

const F = {
  tr: {
    title: "Bizi Değerlendirin",
    intro:
      "Deneyiminizi bizimle paylaşın.",
    table: "Masa numarası",
    tablePlaceholder: "Örn. 12 ya da A4",
    staff: "Sizinle kim ilgilendi?",
    service: "Hizmet kalitesi",
    food: "Yemek kalitesi",
    speed: "Hizmet hızı",
    starLabel: "{n} yıldız",
    levels: ["Çok kötü", "Kötü", "Orta", "İyi", "Mükemmel"],
    reasonsTitle: "Neyi daha iyi yapabilirdik?",
    note: "Notunuz",
    writeReason: "Sebebi yazın",
    reasonHint: "Bir sebep seçin ya da yazın.",
    missing: {
      table: "Masa numaranızı girin",
      staff: "Sizinle ilgilenen personeli seçin",
      ratings: "Üç alanı da puanlayın",
      reason: "Bir sebep seçin ya da yazın",
    },
    submit: "Gönder",
    sending: "Gönderiliyor...",
    close: "Kapat",
    thanksTitle: "Teşekkürler!",
    thanksText: "Değerlendirmeniz alındı.",
    errors: {
      FEEDBACK_REASON_REQUIRED: "2 yıldız ve altı için sebep yazmanız gerekir.",
      FEEDBACK_STAFF_REQUIRED: "Lütfen sizinle ilgilenen personeli seçin.",
      FEEDBACK_RATE_LIMITED:
        "Çok fazla değerlendirme gönderildi, lütfen daha sonra deneyin.",
      FEEDBACK_SEND_FAILED:
        "Değerlendirme şu anda gönderilemedi, lütfen tekrar deneyin.",
      FEEDBACK_INVALID_TOKEN:
        "QR kod geçersiz, lütfen masadaki güncel QR kodu okutun.",
      FEEDBACK_DISABLED: "Bu restoran şu anda değerlendirme almıyor.",
      generic: "Bir sorun oluştu, lütfen tekrar deneyin.",
    },
  },
  en: {
    title: "Rate Us",
    intro: "Share your experience with us.",
    table: "Table number",
    tablePlaceholder: "e.g. 12 or A4",
    staff: "Who looked after you?",
    service: "Service quality",
    food: "Food quality",
    speed: "Service speed",
    starLabel: "{n} stars",
    levels: ["Very poor", "Poor", "Average", "Good", "Excellent"],
    reasonsTitle: "What could we do better?",
    note: "Your note",
    writeReason: "Please write the reason",
    reasonHint: "Pick a reason or write one.",
    missing: {
      table: "Enter your table number",
      staff: "Choose who looked after you",
      ratings: "Rate all three areas",
      reason: "Pick a reason or write one",
    },
    submit: "Send",
    sending: "Sending...",
    close: "Close",
    thanksTitle: "Thank you!",
    thanksText: "Your rating has been received.",
    errors: {
      FEEDBACK_REASON_REQUIRED:
        "Please tell us the reason for a rating of 2 stars or below.",
      FEEDBACK_STAFF_REQUIRED:
        "Please choose the staff member who looked after you.",
      FEEDBACK_RATE_LIMITED:
        "Too many ratings were sent, please try again later.",
      FEEDBACK_SEND_FAILED:
        "Your rating could not be sent right now, please try again.",
      FEEDBACK_INVALID_TOKEN:
        "Invalid QR code, please scan the current QR code on the table.",
      FEEDBACK_DISABLED: "This restaurant is not accepting ratings right now.",
      generic: "Something went wrong, please try again.",
    },
  },
  ru: {
    title: "Оцените нас",
    intro: "Поделитесь впечатлениями.",
    table: "Номер стола",
    tablePlaceholder: "Напр. 12 или A4",
    staff: "Кто вас обслуживал?",
    service: "Качество обслуживания",
    food: "Качество еды",
    speed: "Скорость обслуживания",
    starLabel: "Звёзд: {n}",
    levels: ["Очень плохо", "Плохо", "Средне", "Хорошо", "Отлично"],
    reasonsTitle: "Что нам стоит улучшить?",
    note: "Ваш комментарий",
    writeReason: "Напишите причину",
    reasonHint: "Выберите причину или напишите свою.",
    missing: {
      table: "Введите номер стола",
      staff: "Выберите, кто вас обслуживал",
      ratings: "Оцените все три пункта",
      reason: "Выберите причину или напишите свою",
    },
    submit: "Отправить",
    sending: "Отправка...",
    close: "Закрыть",
    thanksTitle: "Спасибо!",
    thanksText: "Ваша оценка получена.",
    errors: {
      FEEDBACK_REASON_REQUIRED: "Для оценки 2 звезды и ниже укажите причину.",
      FEEDBACK_STAFF_REQUIRED: "Выберите сотрудника, который вас обслуживал.",
      FEEDBACK_RATE_LIMITED:
        "Отправлено слишком много оценок, попробуйте позже.",
      FEEDBACK_SEND_FAILED:
        "Сейчас не удалось отправить оценку, попробуйте ещё раз.",
      FEEDBACK_INVALID_TOKEN:
        "QR-код недействителен, отсканируйте актуальный QR-код на столе.",
      FEEDBACK_DISABLED: "Этот ресторан сейчас не принимает оценки.",
      generic: "Что-то пошло не так, попробуйте ещё раз.",
    },
  },
  de: {
    title: "Bewerten Sie uns",
    intro:
      "Teilen Sie Ihre Erfahrung mit uns.",
    table: "Tischnummer",
    tablePlaceholder: "z. B. 12 oder A4",
    staff: "Wer hat Sie bedient?",
    service: "Servicequalität",
    food: "Essensqualität",
    speed: "Servicegeschwindigkeit",
    starLabel: "{n} Sterne",
    levels: ["Sehr schlecht", "Schlecht", "Mittel", "Gut", "Ausgezeichnet"],
    reasonsTitle: "Was können wir besser machen?",
    note: "Ihre Anmerkung",
    writeReason: "Bitte Grund schreiben",
    reasonHint: "Wählen Sie einen Grund oder schreiben Sie einen.",
    missing: {
      table: "Tischnummer eingeben",
      staff: "Wählen Sie, wer Sie bedient hat",
      ratings: "Bewerten Sie alle drei Bereiche",
      reason: "Grund wählen oder schreiben",
    },
    submit: "Senden",
    sending: "Wird gesendet...",
    close: "Schließen",
    thanksTitle: "Vielen Dank!",
    thanksText: "Ihre Bewertung ist bei uns eingegangen.",
    errors: {
      FEEDBACK_REASON_REQUIRED:
        "Bei 2 Sternen oder weniger geben Sie bitte einen Grund an.",
      FEEDBACK_STAFF_REQUIRED:
        "Bitte wählen Sie die Person aus, die Sie bedient hat.",
      FEEDBACK_RATE_LIMITED:
        "Zu viele Bewertungen gesendet, bitte später erneut versuchen.",
      FEEDBACK_SEND_FAILED:
        "Ihre Bewertung konnte gerade nicht gesendet werden, bitte erneut versuchen.",
      FEEDBACK_INVALID_TOKEN:
        "QR-Code ungültig, bitte scannen Sie den aktuellen QR-Code am Tisch.",
      FEEDBACK_DISABLED:
        "Dieses Restaurant nimmt derzeit keine Bewertungen an.",
      generic: "Etwas ist schiefgelaufen, bitte erneut versuchen.",
    },
  },
} as const;

type Criterion = keyof FeedbackRatings;
const CRITERIA: { id: Criterion; icon: typeof Star }[] = [
  { id: "service", icon: ConciergeBell },
  { id: "food", icon: Utensils },
  { id: "speed", icon: Timer },
];

function StarRow({
  label,
  icon: Icon,
  value,
  levels,
  onChange,
  starLabel,
}: {
  label: string;
  icon: typeof Star;
  value: number;
  levels: readonly string[];
  onChange: (n: number) => void;
  starLabel: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 text-sm font-semibold">
          <Icon size={16} className="text-accent" />
          {label}
        </span>
        <span
          aria-live="polite"
          className="min-h-4 text-xs font-medium text-amber-400"
        >
          {value > 0 ? levels[value - 1] : ""}
        </span>
      </div>
      <div
        role="radiogroup"
        aria-label={label}
        className="flex justify-between"
      >
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            aria-label={starLabel.replace("{n}", String(n))}
            onClick={() => onChange(n)}
            className="flex h-11 flex-1 items-center justify-center rounded-lg text-amber-400 transition-transform active:scale-90"
          >
            <Star
              size={34}
              strokeWidth={1.6}
              fill={n <= value ? "currentColor" : "none"}
              className={
                n <= value
                  ? "drop-shadow-[0_0_6px_rgba(251,191,36,0.45)]"
                  : "text-muted-foreground/45"
              }
            />
          </button>
        ))}
      </div>
    </div>
  );
}

/** Müşteri değerlendirme formu: masa, personel, 3 puan; 2 yıldız ve altında sebep zorunlu. E-postayla iletilir, saklanmaz. */
export default function FeedbackModal({
  slug,
  token,
  staff,
  reasons: reasonOptions,
  cardGlow,
  lang,
  onClose,
}: {
  slug: string;
  token: string | null;
  staff: StaffMember[];
  reasons: FeedbackReasonItem[];
  cardGlow?: boolean;
  lang: Lang;
  onClose: () => void;
}) {
  const t = F[lang];
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef);
  const glowDelay = useGlowDelay();

  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const prev = { html: html.style.overflow, body: body.style.overflow };
    html.style.overflow = "hidden";
    body.style.overflow = "hidden";
    return () => {
      html.style.overflow = prev.html;
      body.style.overflow = prev.body;
    };
  }, []);

  const [tableNumber, setTableNumber] = useState("");
  const [staffId, setStaffId] = useState<string | null>(null);
  const [ratings, setRatings] = useState<FeedbackRatings>({
    service: 0,
    food: 0,
    speed: 0,
  });
  const [reasons, setReasons] = useState<string[]>([]);
  const [comment, setComment] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rated = ratings.service > 0 && ratings.food > 0 && ratings.speed > 0;
  const lowRated = rated && needsReason(ratings);
  const lowAreas = lowCriteria(ratings);
  const visibleOptions = reasonOptions.filter((o) =>
    lowAreas.includes((o.category ?? "service") as FeedbackCriterion),
  );
  const activeReasons = reasons.filter((id) =>
    visibleOptions.some((o) => o.id === id),
  );
  const missing: FeedbackMissing | null = missingFeedbackField({
    tableNumber,
    staffRequired: staff.length > 0,
    staffId,
    ratings,
    comment,
    reasons: activeReasons,
  });

  function toggleReason(id: string) {
    setReasons((list) =>
      list.includes(id) ? list.filter((c) => c !== id) : [...list, id],
    );
  }

  const reasonLabel = (r: FeedbackReasonItem) =>
    r.name?.[lang] || r.name?.tr || "";

  async function submit() {
    if (missing || sending) return;
    setSending(true);
    setError(null);
    try {
      await menuService.sendFeedback(slug, token, {
        tableNumber: tableNumber.trim(),
        staffId,
        serviceRating: ratings.service,
        foodRating: ratings.food,
        speedRating: ratings.speed,
        comment: comment.trim() || null,
        // Yükseltilen puanın eski sebepleri gönderilmez.
        reasons: lowRated ? activeReasons : [],
      });
      setDone(true);
    } catch (err) {
      const code = err instanceof ApiError ? err.code : undefined;
      const known =
        code && code in t.errors ? (code as keyof typeof t.errors) : "generic";
      setError(t.errors[known]);
    } finally {
      setSending(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 px-4 py-16 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => e.key === "Escape" && onClose()}
    >
      <div className="relative w-full max-w-md">
        <button
          type="button"
          onClick={onClose}
          aria-label={t.close}
          className="absolute -top-12 right-0 flex size-10 items-center justify-center rounded-full bg-white/15 text-white shadow-lg backdrop-blur transition-colors hover:bg-white/25"
        >
          <X size={20} />
        </button>

        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-label={t.title}
          tabIndex={-1}
          className={`relative flex max-h-[calc(100dvh-8rem)] w-full flex-col overflow-hidden rounded-3xl border border-border bg-card shadow-2xl ${
            cardGlow ? "animate-border-glow" : ""
          }`}
          style={cardGlow ? { animationDelay: glowDelay } : undefined}
        >
          {/* Kaydırma alanı kartın içinde: çubuk köşelere taşmaz */}
          <div className="mx-1.5 my-2 flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto overscroll-contain p-5">
            {done ? (
              <div className="flex flex-col items-center gap-3 py-8 text-center">
                <span className="animate-pop flex size-24 items-center justify-center rounded-full bg-accent/15 text-accent">
                  <CheckCircle2 size={64} strokeWidth={1.6} />
                </span>
                <h2 className="text-2xl font-bold">{t.thanksTitle}</h2>
                <p className="max-w-xs text-sm text-muted-foreground">
                  {t.thanksText}
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-3 rounded-full accent-gradient px-8 py-3 text-sm font-semibold text-accent-foreground shadow-[var(--shadow-glow)]"
                >
                  {t.close}
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center gap-3">
                  <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl accent-gradient text-accent-foreground shadow-[var(--shadow-glow)]">
                    <MessageSquareHeart size={22} />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-xl font-bold leading-tight">
                      {t.title}
                    </h2>
                    <p className="text-sm text-muted-foreground">{t.intro}</p>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="fb-table" className="text-sm font-semibold">
                    {t.table}
                  </label>
                  <input
                    id="fb-table"
                    value={tableNumber}
                    maxLength={20}
                    autoComplete="off"
                    onChange={(e) => setTableNumber(e.target.value)}
                    placeholder={t.tablePlaceholder}
                    className="w-full rounded-xl border border-border bg-background px-3 py-3 text-center text-lg font-semibold outline-none ring-accent/30 focus:ring-2"
                  />
                </div>

                {staff.length > 0 && (
                  <fieldset className="flex flex-col gap-2">
                    <legend className="mb-1 text-sm font-semibold">
                      {t.staff}
                    </legend>
                    <div className="grid grid-cols-3 gap-2.5">
                      {staff.map((member) => {
                        const selected = staffId === member.id;
                        return (
                          <button
                            key={member.id}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => setStaffId(member.id)}
                            className={`group relative flex flex-col overflow-hidden rounded-2xl border-2 bg-background text-center transition-all ${
                              selected
                                ? "border-accent shadow-[var(--shadow-glow)]"
                                : "border-transparent ring-1 ring-border hover:ring-accent/40"
                            }`}
                          >
                            <span className="relative block aspect-[3/4] w-full bg-muted">
                              {member.photoUrl ? (
                                <Image
                                  src={member.photoUrl}
                                  alt=""
                                  fill
                                  sizes="140px"
                                  className="object-cover"
                                />
                              ) : (
                                <span className="flex size-full items-center justify-center text-muted-foreground">
                                  <User size={32} />
                                </span>
                              )}
                              {selected && (
                                <span className="absolute right-1.5 top-1.5 flex size-6 items-center justify-center rounded-full accent-gradient text-accent-foreground shadow">
                                  <Check size={14} strokeWidth={3} />
                                </span>
                              )}
                              <span className="pointer-events-none absolute inset-x-0 bottom-0 flex min-h-[38%] items-end justify-center bg-gradient-to-t from-black/80 via-black/40 to-transparent px-2 pb-2.5 pt-8">
                                <span className="line-clamp-2 text-[13px] font-semibold leading-tight tracking-wide text-white drop-shadow">
                                  {member.fullName}
                                </span>
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                )}

                <div className="flex flex-col gap-4 rounded-2xl bg-muted p-4">
                  {CRITERIA.map(({ id, icon }) => (
                    <StarRow
                      key={id}
                      label={t[id]}
                      icon={icon}
                      value={ratings[id]}
                      levels={t.levels}
                      starLabel={t.starLabel}
                      onChange={(n) => setRatings((r) => ({ ...r, [id]: n }))}
                    />
                  ))}
                </div>

                {visibleOptions.length > 0 && (
                  <div className="flex flex-col gap-2.5">
                    <p className="text-sm font-semibold">{t.reasonsTitle}</p>
                    <div className="flex flex-wrap gap-2">
                      {visibleOptions.map((option) => {
                        const on = reasons.includes(option.id ?? "");
                        return (
                          <button
                            key={option.id}
                            type="button"
                            aria-pressed={on}
                            onClick={() => toggleReason(option.id ?? "")}
                            className={`rounded-full border px-3 py-1.5 text-sm font-medium transition-colors ${
                              on
                                ? "border-accent bg-accent/15 text-foreground"
                                : "border-border bg-background text-muted-foreground hover:border-accent/40"
                            }`}
                          >
                            {reasonLabel(option)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="fb-comment" className="text-sm font-semibold">
                    {t.note}
                  </label>
                  <textarea
                    id="fb-comment"
                    value={comment}
                    maxLength={1000}
                    rows={3}
                    onChange={(e) => setComment(e.target.value)}
                    className="w-full resize-none rounded-xl border border-border bg-background px-3 py-2.5 text-base outline-none ring-accent/30 focus:ring-2"
                  />
                  {lowRated && activeReasons.length === 0 && !comment.trim() && (
                    <p className="text-xs text-red-400">
                      {visibleOptions.length > 0 ? t.reasonHint : t.writeReason}
                    </p>
                  )}
                </div>

                {error && (
                  <p
                    role="alert"
                    className="rounded-xl border border-red-500/40 bg-red-500/10 px-3 py-2 text-sm text-red-400"
                  >
                    {error}
                  </p>
                )}

                <div className="sticky -bottom-5 -mx-5 -mb-5 flex flex-col gap-2 bg-card/95 px-5 pb-5 pt-3 backdrop-blur">
                  {missing && (
                    <p className="text-center text-xs text-muted-foreground">
                      {t.missing[missing]}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={() => void submit()}
                    disabled={missing !== null || sending}
                    className="rounded-full accent-gradient px-6 py-3.5 text-base font-bold text-accent-foreground shadow-[var(--shadow-glow)] transition-all enabled:hover:scale-[1.01] disabled:opacity-40 disabled:shadow-none"
                  >
                    {sending ? t.sending : t.submit}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
