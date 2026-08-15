import type { Allergen, Category, Lang, Product, Settings, Tag } from "@/lib/types";
import type {
  AllergenDto,
  CategoryDto,
  ProductDto,
  SettingsAdminDto,
  SettingsPublicDto,
  TagDto,
} from "./backendTypes";

// Backend'in camelCase DTO'larını component'lerin beklediği snake_case src/lib/types.ts şekline çevirir.

function mapSettingsCommon(dto: SettingsPublicDto) {
  return {
    name: dto.name,
    logo_url: dto.logoUrl,
    show_logo_in_menu: dto.showLogoInMenu,
    cover_image_url: dto.coverImageUrl,
    cover_images: dto.coverImages,
    cover_slide_seconds: dto.coverSlideSeconds,
    splash_duration_ms: dto.splashDurationMs,
    currency: dto.currency,
    default_language: dto.defaultLanguage as Lang,
    theme: dto.theme,
    theme_custom_color: dto.themeCustomColor,
    menu_bg_color: dto.menuBgColor,
    menu_bg_image_url: dto.menuBgImageUrl,
    name_font: dto.nameFont,
    apply_font_everywhere: dto.applyFontEverywhere,
    category_cards: dto.categoryCards,
    card_glow: dto.cardGlow,
    google_review_url: dto.googleReviewUrl,
    instagram_url: dto.instagramUrl,
    tiktok_url: dto.tiktokUrl,
    x_url: dto.xUrl,
    facebook_url: dto.facebookUrl,
    contact_phone: dto.contactPhone,
    contact_phone_2: dto.contactPhone2,
    contact_address: dto.contactAddress,
    location_url: dto.locationUrl,
    welcome_images: dto.welcomeImages,
    welcome_slide_seconds: dto.welcomeSlideSeconds,
  };
}

export function mapSettingsAdmin(dto: SettingsAdminDto): Settings {
  return {
    id: 0,
    restaurant_id: dto.restaurantId,
    qr_token: dto.qrToken,
    qr_regenerated_at: dto.qrRegeneratedAt,
    updated_at: "",
    ...mapSettingsCommon(dto),
  };
}

export function mapSettingsPublic(dto: SettingsPublicDto): Settings {
  return {
    id: 0,
    restaurant_id: "",
    qr_token: null,
    qr_regenerated_at: null,
    updated_at: "",
    ...mapSettingsCommon(dto),
  };
}

export function mapCategory(dto: CategoryDto): Category {
  return {
    id: dto.id,
    name: dto.name,
    image_url: dto.imageUrl,
    sort_order: dto.sortOrder,
    is_active: dto.isActive,
    is_wide: dto.isWide,
    created_at: dto.createdAt,
  };
}

export function mapAllergen(dto: AllergenDto): Allergen {
  return {
    id: dto.id,
    name: dto.name,
    color: dto.color,
    sort_order: dto.sortOrder,
    created_at: dto.createdAt,
  };
}

export function mapTag(dto: TagDto): Tag {
  return {
    id: dto.id,
    name: dto.name,
    emoji: dto.emoji,
    color: dto.color,
    is_quick_filter: dto.isQuickFilter,
    sort_order: dto.sortOrder,
    created_at: dto.createdAt,
  };
}

export function mapProduct(dto: ProductDto): Product {
  return {
    id: dto.id,
    category_id: dto.categoryId,
    name: dto.name,
    description: dto.description,
    ingredients: dto.ingredients,
    price: dto.price,
    discount_price: dto.discountPrice,
    image_url: dto.imageUrl,
    gallery_urls: dto.galleryUrls ?? [],
    tag_ids: dto.tagIds,
    allergen_ids: dto.allergenIds,
    is_active: dto.isActive,
    sort_order: dto.sortOrder,
    created_at: dto.createdAt,
    updated_at: dto.updatedAt,
    calories: dto.calories,
    protein_g: dto.proteinG,
    carbs_g: dto.carbsG,
    fat_g: dto.fatG,
  };
}
