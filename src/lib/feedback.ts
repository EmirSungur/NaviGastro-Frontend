/** Değerlendirme kuralları (backend ile aynı: 2 yıldız ve altı = sebep zorunlu). */
const LOW_RATING_MAX = 2;

export interface FeedbackRatings {
  service: number;
  food: number;
  speed: number;
}

export function needsReason(ratings: FeedbackRatings): boolean {
  return Math.min(ratings.service, ratings.food, ratings.speed) <= LOW_RATING_MAX;
}

export type FeedbackCriterion = keyof FeedbackRatings;

export function lowCriteria(ratings: FeedbackRatings): FeedbackCriterion[] {
  return (["service", "food", "speed"] as const).filter((c) => ratings[c] > 0 && ratings[c] <= LOW_RATING_MAX);
}

export type FeedbackMissing = "table" | "staff" | "ratings" | "reason";

/** Gönderilebilmesi için eksik ilk alan (yoksa null); puan 0 = verilmedi. */
export function missingFeedbackField(input: {
  tableNumber: string;
  staffRequired: boolean;
  staffId: string | null;
  ratings: FeedbackRatings;
  comment: string;
  reasons: readonly string[];
}): FeedbackMissing | null {
  const { ratings } = input;
  if (!input.tableNumber.trim()) return "table";
  if (input.staffRequired && !input.staffId) return "staff";
  if (ratings.service < 1 || ratings.food < 1 || ratings.speed < 1) return "ratings";
  if (needsReason(ratings) && !input.comment.trim() && input.reasons.length === 0) return "reason";
  return null;
}

export function canSubmitFeedback(input: Parameters<typeof missingFeedbackField>[0]): boolean {
  return missingFeedbackField(input) === null;
}
