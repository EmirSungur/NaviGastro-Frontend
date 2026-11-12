import * as menuService from "@/services/menuService";
import MenuClient from "@/components/menu/MenuClient";

export const revalidate = 30;

export default async function MenuPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ t?: string }>;
}) {
  const { slug } = await params;
  const { t } = await searchParams;

  let result;
  try {
    result = await menuService.getPublicMenu(slug, t);
  } catch (err) {
    console.error("Menü verisi alınamadı:", err instanceof Error ? err.message : err);
    // Hata sayfasını döndürmek 30 sn ISR önbelleğine yazılırdı; fırlatınca önbelleğe girmez (bkz. error.tsx).
    throw err;
  }

  if (!result.ok && result.reason === "invalid_token") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center">
        <h1 className="text-xl font-bold">Bu QR kod artık geçerli değil</h1>
        <p className="max-w-xs text-sm text-muted-foreground">
          Menüye erişmek için lütfen masadaki güncel QR kodu okutun.
        </p>
      </div>
    );
  }

  if (!result.ok && result.reason === "inactive") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center">
        <h1 className="text-xl font-bold">Bu menü şu anda yayında değil</h1>
        <p className="max-w-xs text-sm text-muted-foreground">Lütfen daha sonra tekrar deneyin.</p>
      </div>
    );
  }

  if (!result.ok) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-6 text-center">
        <h1 className="text-xl font-bold">Restoran bulunamadı</h1>
        <p className="max-w-xs text-sm text-muted-foreground">
          Bu bağlantı geçerli değil. Lütfen masadaki güncel QR kodu okutun.
        </p>
      </div>
    );
  }

  return (
    <MenuClient
      settings={result.settings}
      categories={result.categories}
      products={result.products}
      allergens={result.allergens}
      tags={result.tags}
      staff={result.staff}
      slug={slug}
      token={t ?? null}
    />
  );
}
