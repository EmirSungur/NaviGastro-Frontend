import { ApiError } from "@/services/apiClient";
import type { ApiErrorCode } from "@/services/backendTypes";
import type { AdminDictKey } from "@/lib/admin-i18n";

type Translate = (key: AdminDictKey) => string;

/** Backend hata kodu -> çeviri anahtarı; satisfies sayesinde yeni kod çevirisiz derlenmez. */
const ERROR_KEYS = {
  ALLERGEN_NOT_FOUND: "err_allergen_not_found",
  CATEGORY_NOT_FOUND: "err_category_not_found",
  PRODUCT_NOT_FOUND: "err_product_not_found",
  TAG_NOT_FOUND: "err_tag_not_found",
  RESTAURANT_NOT_FOUND: "err_restaurant_not_found",
  USER_NOT_FOUND: "err_user_not_found",
  RESOURCE_NOT_FOUND: "err_resource_not_found",
  SELECTED_USER_NOT_FOUND: "err_selected_user_not_found",
  SELECTED_RESTAURANT_NOT_FOUND: "err_selected_restaurant_not_found",
  INVALID_CREDENTIALS: "err_invalid_credentials",
  WRONG_PASSWORD: "err_wrong_password",
  ACCOUNT_DISABLED: "err_account_disabled",
  TOO_MANY_LOGIN_ATTEMPTS: "err_too_many_login_attempts",
  NOT_RESTAURANT_ADMIN: "err_not_restaurant_admin",
  UPLOAD_INVALID_CONTEXT: "err_upload_invalid_context",
  UPLOAD_EMPTY: "err_upload_empty",
  UPLOAD_TOO_LARGE: "err_upload_too_large",
  UPLOAD_NOT_IMAGE: "err_upload_not_image",
  UPLOAD_INVALID_PATH: "err_upload_invalid_path",
  INVALID_CATEGORY: "err_invalid_category",
  INVALID_ALLERGENS: "err_invalid_allergens",
  INVALID_TAGS: "err_invalid_tags",
  QR_REGENERATE_LIMIT: "err_qr_regenerate_limit",
  SLUG_TAKEN: "err_slug_taken",
  SLUG_INVALID: "err_slug_invalid",
  SLUG_RESERVED: "err_slug_reserved",
  STAFF_NOT_FOUND: "err_staff_not_found",
  FEEDBACK_DISABLED: "err_feedback_disabled",
  FEEDBACK_INVALID_TOKEN: "err_feedback_invalid_token",
  FEEDBACK_STAFF_REQUIRED: "err_feedback_staff_required",
  FEEDBACK_REASON_REQUIRED: "err_feedback_reason_required",
  FEEDBACK_RATE_LIMITED: "err_feedback_rate_limited",
  FEEDBACK_SEND_FAILED: "err_feedback_send_failed",
  FEEDBACK_EMAIL_REQUIRED: "err_feedback_email_required",
  FEEDBACK_EMAIL_INVALID: "err_feedback_email_invalid",
  FEEDBACK_REASON_INVALID: "err_feedback_reason_invalid",
  DELETE_CONFIRM_MISMATCH: "err_delete_confirm_mismatch",
  PASSWORD_REQUIRED: "err_password_required",
  PASSWORD_TOO_SHORT: "err_password_too_short",
  PASSWORD_RESET_INVALID: "err_password_reset_invalid",
  INVALID_TIMED_PRICE: "err_invalid_timed_price",
  TWO_FACTOR_INVALID: "err_two_factor_invalid",
  TWO_FACTOR_CHALLENGE_INVALID: "err_two_factor_challenge_invalid",
  TWO_FACTOR_NOT_SETUP: "err_two_factor_not_setup",
  TWO_FACTOR_ALREADY_ENABLED: "err_two_factor_already_enabled",
  EMAIL_TAKEN: "err_email_taken",
  USERNAME_TAKEN: "err_username_taken",
  USERNAME_INVALID: "err_username_invalid",
  CANNOT_REMOVE_OWN_SUPER_ADMIN: "err_cannot_remove_own_super_admin",
  CANNOT_DISABLE_SELF: "err_cannot_disable_self",
  CANNOT_DELETE_SELF: "err_cannot_delete_self",
  LAST_SUPER_ADMIN_DEMOTE: "err_last_super_admin_demote",
  LAST_SUPER_ADMIN_DISABLE: "err_last_super_admin_disable",
  SUPER_ADMIN_NOT_DELETABLE: "err_super_admin_not_deletable",
  VALIDATION_FAILED: "err_validation_failed",
  INTERNAL_ERROR: "err_internal_error",
} as const satisfies Record<ApiErrorCode, AdminDictKey>;

function keyFor(code: string): AdminDictKey | null {
  return code in ERROR_KEYS ? ERROR_KEYS[code as ApiErrorCode] : null;
}

function fill(template: string, params: Record<string, string | number> | undefined): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => (name in params ? String(params[name]) : match));
}

/** Backend kod + parametreden kullanıcının dilinde metin üretir; kod yoksa HTTP durumuna, o da yoksa genel metne düşer. */
export function apiErrorText(err: unknown, t: Translate): string {
  if (err instanceof ApiError) {
    const byCode = err.code ? keyFor(err.code) : null;
    if (byCode) return fill(t(byCode), err.params);
    if (err.status === 401) return t("err_unauthorized");
    if (err.status === 403) return t("err_forbidden");
    return t("err_internal_error");
  }
  return err instanceof Error ? err.message : String(err);
}
