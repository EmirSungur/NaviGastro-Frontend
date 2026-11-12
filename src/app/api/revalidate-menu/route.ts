import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { ApiError } from "@/services/apiClient";
import { apiFetchServer } from "@/services/apiServer";

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Admin panelde bir kayıt (ayarlar, kategori, ürün, etiket) değiştiğinde çağrılır.
 * /[slug]/menu sayfası 30sn ISR ile önbelleğe alınıyor; bu olmadan değişiklikler
 * önbellek süresi dolana kadar müşteri menüsüne yansımıyordu.
 *
 * Yalnızca o restorana erişimi olan (ya da süper admin) oturum açmış kullanıcı çağırabilir:
 * yetki kontrolünü backend yapar — restoranın admin ayarları ucuna oturum token'ıyla istek atıp
 * başarılı olup olmadığına bakılır. Böylece kimse dışarıdan istek atıp önbelleği boşaltamaz.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => ({}))) as { slug?: string };
  const slug = body.slug;
  if (!slug || !SLUG.test(slug)) {
    return NextResponse.json({ error: "geçerli bir slug gerekli" }, { status: 400 });
  }

  try {
    await apiFetchServer(`/admin/${slug}/settings`);
  } catch (err) {
    if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
      return NextResponse.json({ error: "yetkisiz" }, { status: err.status });
    }
    console.error("revalidate-menu: yetki doğrulanamadı:", err instanceof Error ? `${err.message} (${String((err as Error & { cause?: unknown }).cause)})` : err);
    return NextResponse.json({ error: "doğrulanamadı" }, { status: 502 });
  }

  revalidatePath(`/${slug}/menu`);
  return NextResponse.json({ revalidated: true });
}
