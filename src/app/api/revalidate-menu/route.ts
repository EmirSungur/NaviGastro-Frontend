import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

/**
 * Admin panelde bir kayıt (ayarlar, kategori, ürün, etiket) değiştiğinde çağrılır.
 * /menu/[slug] sayfası 30sn ISR ile önbelleğe alınıyor; bu olmadan değişiklikler
 * önbellek süresi dolana kadar müşteri menüsüne yansımıyordu.
 */
export async function POST(request: NextRequest) {
  const { slug } = (await request.json()) as { slug?: string };
  if (!slug) {
    return NextResponse.json({ error: "slug gerekli" }, { status: 400 });
  }
  revalidatePath(`/menu/${slug}`);
  return NextResponse.json({ revalidated: true });
}
