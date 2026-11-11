import { describe, expect, it } from "vitest";
import { ApiError } from "@/services/apiClient";
import { ADMIN_DICT, type AdminDictKey } from "@/lib/admin-i18n";
import { apiErrorText } from "@/lib/api-error-text";

const tr = (k: AdminDictKey) => ADMIN_DICT.tr[k];
const en = (k: AdminDictKey) => ADMIN_DICT.en[k];
const de = (k: AdminDictKey) => ADMIN_DICT.de[k];

describe("apiErrorText", () => {
  it("backend kodunu seçili dilde metne çevirir", () => {
    const err = new ApiError(400, "Türkçe yedek mesaj", "EMAIL_TAKEN", { email: "a@b.com" });
    expect(apiErrorText(err, tr)).toBe("Bu e-posta zaten kullanılıyor: a@b.com");
    expect(apiErrorText(err, en)).toBe("This email is already in use: a@b.com");
    expect(apiErrorText(err, de)).toBe("Diese E-Mail wird bereits verwendet: a@b.com");
  });

  it("parametreleri yerleştirir, eksik parametreyi olduğu gibi bırakır", () => {
    const limit = new ApiError(400, "x", "QR_REGENERATE_LIMIT", { daysLeft: 12 });
    expect(apiErrorText(limit, en)).toContain("12 days");
    const missing = new ApiError(400, "x", "PASSWORD_TOO_SHORT");
    expect(apiErrorText(missing, en)).toContain("{min}");
  });

  it("kod tanınmıyorsa HTTP durumuna, o da yoksa genel hata metnine düşer", () => {
    expect(apiErrorText(new ApiError(401, "x", "BILINMEYEN_KOD"), en)).toBe(en("err_unauthorized"));
    expect(apiErrorText(new ApiError(403, "x"), en)).toBe(en("err_forbidden"));
    expect(apiErrorText(new ApiError(500, "Server Error"), en)).toBe(en("err_internal_error"));
    expect(apiErrorText(new Error("ağ hatası"), en)).toBe("ağ hatası");
  });

  it.each(["err_", "sa_"])("her dilde aynı %s anahtarları vardır (eksik çeviri kalmaz)", (prefix) => {
    const keys = (lang: keyof typeof ADMIN_DICT) =>
      Object.keys(ADMIN_DICT[lang])
        .filter((k) => k.startsWith(prefix))
        .sort();
    const base = keys("tr");
    expect(base.length).toBeGreaterThan(30);
    expect(keys("en")).toEqual(base);
    expect(keys("ru")).toEqual(base);
    expect(keys("de")).toEqual(base);
  });
});
