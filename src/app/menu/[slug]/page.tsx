import { createClient } from "@/lib/supabase/server";
import type { Allergen, Category, Product, Settings, Tag } from "@/lib/types";
import MenuClient from "@/components/menu/MenuClient";

export const revalidate = 30;

interface PublicMenuResult {
  ok: boolean;
  reason?: "not_found" | "invalid_token";
  settings?: Pick<
    Settings,
    | "name"
    | "logo_url"
    | "show_logo_in_menu"
    | "cover_image_url"
    | "cover_images"
    | "cover_slide_seconds"
    | "splash_duration_ms"
    | "currency"
    | "default_language"
    | "theme"
    | "theme_custom_color"
    | "menu_bg_color"
    | "menu_bg_image_url"
    | "name_font"
    | "apply_font_everywhere"
    | "category_cards"
    | "google_review_url"
    | "instagram_url"
    | "tiktok_url"
    | "x_url"
    | "facebook_url"
    | "contact_phone"
    | "contact_phone_2"
    | "contact_address"
    | "location_url"
  > | null;
  categories?: Category[];
  products?: Product[];
  allergens?: Allergen[];
  tags?: Tag[];
}

export default async function MenuPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { slug } = await params;
  const { t } = await searchParams;
  const supabase = await createClient();

  const { data, error } = await supabase.rpc("get_public_menu", {
    p_slug: slug,
    p_token: t ?? null,
  });

  if (error) {
    console.error("Menü verisi alınamadı:", error.message);
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center">
        <h1 className="text-xl font-bold">Menü şu anda yüklenemiyor</h1>
        <p className="max-w-xs text-sm text-muted-foreground">
          Lütfen birazdan tekrar deneyin. Sorun devam ederse restorana bildirin.
        </p>
      </div>
    );
  }

  const result = data as PublicMenuResult;

  if (!result?.ok && result?.reason === "invalid_token") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center">
        <h1 className="text-xl font-bold">Bu QR kod artık geçerli değil</h1>
        <p className="max-w-xs text-sm text-muted-foreground">
          Menüye erişmek için lütfen masadaki güncel QR kodu okutun.
        </p>
      </div>
    );
  }

  if (!result?.ok) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center">
        <h1 className="text-xl font-bold">Restoran bulunamadı</h1>
        <p className="max-w-xs text-sm text-muted-foreground">
          Bu bağlantı geçerli değil. Lütfen masadaki güncel QR kodu okutun.
        </p>
      </div>
    );
  }

  const s: Settings | null = result.settings
    ? {
        id: 0,
        restaurant_id: "",
        qr_token: null,
        updated_at: "",
        ...result.settings,
      }
    : null;

  return (
    <MenuClient
      settings={s}
      categories={result.categories ?? []}
      products={result.products ?? []}
      allergens={result.allergens ?? []}
      tags={result.tags ?? []}
    />
  );
}
