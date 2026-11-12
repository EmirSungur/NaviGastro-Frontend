import { describe, expect, it } from "vitest";
import { canSubmitFeedback, missingFeedbackField, needsReason } from "../feedback";

const base = { tableNumber: "5", staffRequired: true, staffId: "s1", comment: "", reasons: [] as string[] };
const good = { service: 5, food: 5, speed: 5 };

describe("needsReason", () => {
  it("2 yıldız ve altında sebep ister", () => {
    expect(needsReason({ service: 5, food: 2, speed: 5 })).toBe(true);
    expect(needsReason({ service: 1, food: 5, speed: 5 })).toBe(true);
  });
  it("3 yıldız ve üzeri sebep istemez", () => {
    expect(needsReason({ service: 3, food: 3, speed: 3 })).toBe(false);
    expect(needsReason({ service: 4, food: 4, speed: 5 })).toBe(false);
  });
});

describe("missingFeedbackField", () => {
  it("eksik olan ilk alanı söyler", () => {
    expect(missingFeedbackField({ ...base, tableNumber: " ", ratings: good })).toBe("table");
    expect(missingFeedbackField({ ...base, staffId: null, ratings: good })).toBe("staff");
    expect(missingFeedbackField({ ...base, ratings: { service: 5, food: 0, speed: 5 } })).toBe("ratings");
    expect(missingFeedbackField({ ...base, ratings: { service: 2, food: 5, speed: 5 } })).toBe("reason");
    expect(missingFeedbackField({ ...base, ratings: good })).toBeNull();
  });
});

describe("canSubmitFeedback", () => {
  it("personel listesi yoksa seçim şart değildir", () => {
    expect(canSubmitFeedback({ ...base, staffRequired: false, staffId: null, ratings: good })).toBe(true);
  });
  it("düşük puanda hazır sebep ya da yazılı not yeter", () => {
    const low = { service: 2, food: 5, speed: 5 };
    expect(canSubmitFeedback({ ...base, ratings: low })).toBe(false);
    expect(canSubmitFeedback({ ...base, comment: "Geç geldi", ratings: low })).toBe(true);
    expect(canSubmitFeedback({ ...base, reasons: ["SLOW_SERVICE"], ratings: low })).toBe(true);
    expect(canSubmitFeedback({ ...base, comment: "   ", ratings: low })).toBe(false);
  });
  it("yüksek puanda sebep gerekmez", () => {
    expect(canSubmitFeedback({ ...base, ratings: { service: 4, food: 5, speed: 4 } })).toBe(true);
  });
});
