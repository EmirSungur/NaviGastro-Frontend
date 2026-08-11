// Backend (Spring Boot) DTO şekilleri — Java record'ların camelCase JSON karşılığı.
// Bunlar sadece services/ katmanı içinde kullanılır; component'ler hâlâ
// src/lib/types.ts'teki snake_case tipleri görür (mapper'lar bkz. ./mappers.ts).

export interface BackendLocalizedText {
  tr: string;
  en?: string | null;
  ru?: string | null;
  de?: string | null;
}

export interface LoginResponseDto {
  token: string;
  userId: string;
  email: string;
}

export interface RestaurantSummaryDto {
  id: string;
  slug: string;
  name: string;
}

export interface SettingsAdminDto {
  restaurantId: string;
  name: string;
  logoUrl: string | null;
  showLogoInMenu: boolean;
  coverImageUrl: string | null;
  coverImages: string[];
  coverSlideSeconds: number;
  splashDurationMs: number;
  currency: string;
  defaultLanguage: string;
  qrToken: string | null;
  theme: string;
  themeCustomColor: string | null;
  menuBgColor: string | null;
  menuBgImageUrl: string | null;
  nameFont: string;
  applyFontEverywhere: boolean;
  categoryCards: boolean;
  googleReviewUrl: string | null;
  instagramUrl: string | null;
  tiktokUrl: string | null;
  xUrl: string | null;
  facebookUrl: string | null;
  contactPhone: string | null;
  contactPhone2: string | null;
  contactAddress: string | null;
  locationUrl: string | null;
}

export type SettingsPublicDto = Omit<SettingsAdminDto, "restaurantId" | "qrToken">;

export interface CategoryDto {
  id: string;
  name: BackendLocalizedText;
  imageUrl: string | null;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
}

export interface AllergenDto {
  id: string;
  name: BackendLocalizedText;
  color: string;
  sortOrder: number;
  createdAt: string;
}

export interface TagDto {
  id: string;
  name: BackendLocalizedText;
  emoji: string;
  color: string;
  isQuickFilter: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface ProductDto {
  id: string;
  categoryId: string | null;
  name: BackendLocalizedText;
  description: BackendLocalizedText | null;
  ingredients: BackendLocalizedText | null;
  price: number;
  discountPrice: number | null;
  imageUrl: string | null;
  allergenIds: string[];
  tagIds: string[];
  isActive: boolean;
  sortOrder: number;
  calories: number | null;
  proteinG: number | null;
  carbsG: number | null;
  fatG: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface PublicMenuDto {
  ok: boolean;
  reason?: "not_found" | "invalid_token";
  settings: SettingsPublicDto | null;
  categories: CategoryDto[] | null;
  products: ProductDto[] | null;
  allergens: AllergenDto[] | null;
  tags: TagDto[] | null;
}
