"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { createClient } from "@/lib/supabase/client";
import type { Allergen, Category, Product, Tag } from "@/lib/types";
import { X, Upload, Loader2, Eye, Crop } from "lucide-react";
import ImageCropModal from "./ImageCropModal";
import ImageViewerModal from "@/components/shared/ImageViewerModal";
import { useRestaurant } from "@/lib/restaurant-context";
import { deleteMenuImage } from "@/lib/supabase/storage";
import { useFocusTrap } from "@/lib/useFocusTrap";
import { imageTooLarge } from "@/lib/upload-limits";

export default function ProductForm({
  product,
  categories,
  allergens,
  tags,
  onClose,
  onSaved,
}: {
  product: Product | null;
  categories: Category[];
  allergens: Allergen[];
  tags: Tag[];
  onClose: () => void;
  onSaved: () => void;
}) {
  const supabase = createClient();
  const restaurant = useRestaurant();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  useFocusTrap(dialogRef);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const [nameTr, setNameTr] = useState(product?.name.tr ?? "");
  const [nameEn, setNameEn] = useState(product?.name.en ?? "");
  const [nameRu, setNameRu] = useState(product?.name.ru ?? "");
  const [nameDe, setNameDe] = useState(product?.name.de ?? "");
  const [descTr, setDescTr] = useState(product?.description?.tr ?? "");
  const [descEn, setDescEn] = useState(product?.description?.en ?? "");
  const [descRu, setDescRu] = useState(product?.description?.ru ?? "");
  const [descDe, setDescDe] = useState(product?.description?.de ?? "");
  const [ingrTr, setIngrTr] = useState(product?.ingredients?.tr ?? "");
  const [ingrEn, setIngrEn] = useState(product?.ingredients?.en ?? "");
  const [ingrRu, setIngrRu] = useState(product?.ingredients?.ru ?? "");
  const [ingrDe, setIngrDe] = useState(product?.ingredients?.de ?? "");
  const [price, setPrice] = useState(product?.price?.toString() ?? "");
  const [calories, setCalories] = useState(product?.calories?.toString() ?? "");
  const [proteinG, setProteinG] = useState(product?.protein_g?.toString() ?? "");
  const [carbsG, setCarbsG] = useState(product?.carbs_g?.toString() ?? "");
  const [fatG, setFatG] = useState(product?.fat_g?.toString() ?? "");
  const [categoryId, setCategoryId] = useState(product?.category_id ?? categories[0]?.id ?? "");
  const [tagIds, setTagIds] = useState<string[]>(product?.tag_ids ?? []);
  const [allergenIds, setAllergenIds] = useState<string[]>(product?.allergen_ids ?? []);
  const [imageUrl, setImageUrl] = useState(product?.image_url ?? "");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [recropUrl, setRecropUrl] = useState<string | null>(null);
  const [viewingImage, setViewingImage] = useState(false);

  function toggleTag(id: string) {
    setTagIds((prev) => (prev.includes(id) ? prev.filter((t) => t !== id) : [...prev, id]));
  }

  function toggleAllergen(id: string) {
    setAllergenIds((prev) => (prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]));
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCropFile(file);
    e.target.value = "";
  }

  async function handleCropped(blob: Blob) {
    setCropFile(null);
    setRecropUrl(null);

    if (imageTooLarge(blob)) {
      setError("Görsel 5 MB sınırını aşıyor. Lütfen daha küçük bir görsel seçin.");
      return;
    }

    setUploading(true);
    setError(null);

    const path = `restaurants/${restaurant.id}/products/${crypto.randomUUID()}.jpg`;
    const { error: uploadError } = await supabase.storage.from("menu-images").upload(path, blob, {
      upsert: true,
      contentType: "image/jpeg",
    });

    if (uploadError) {
      setError("Görsel yüklenemedi: " + uploadError.message);
      setUploading(false);
      return;
    }

    const { data } = supabase.storage.from("menu-images").getPublicUrl(path);
    setImageUrl(data.publicUrl);
    setUploading(false);
    // Eski görsel burada silinmiyor — kayıt (handleSave) başarılı olana kadar
    // form iptal edilebilir, o yüzden silme işlemi kayıt başarılı olduktan
    // sonra yapılıyor (bkz. handleSave).
  }

  async function handleSave() {
    if (!nameTr.trim() || !price) {
      setError("Ürün adı ve fiyat zorunludur.");
      return;
    }
    setSaving(true);
    setError(null);

    const descriptionObj =
      descTr.trim() || descEn.trim() || descRu.trim() || descDe.trim()
        ? {
            tr: descTr.trim(),
            en: descEn.trim() || null,
            ru: descRu.trim() || null,
            de: descDe.trim() || null,
          }
        : null;
    const ingredientsObj =
      ingrTr.trim() || ingrEn.trim() || ingrRu.trim() || ingrDe.trim()
        ? {
            tr: ingrTr.trim(),
            en: ingrEn.trim() || null,
            ru: ingrRu.trim() || null,
            de: ingrDe.trim() || null,
          }
        : null;

    const payload = {
      name: {
        tr: nameTr.trim(),
        en: nameEn.trim() || null,
        ru: nameRu.trim() || null,
        de: nameDe.trim() || null,
      },
      description: descriptionObj,
      ingredients: ingredientsObj,
      price: parseFloat(price),
      category_id: categoryId || null,
      tag_ids: tagIds,
      allergen_ids: allergenIds,
      image_url: imageUrl || null,
      calories: calories.trim() ? parseInt(calories, 10) : null,
      protein_g: proteinG.trim() ? parseFloat(proteinG) : null,
      carbs_g: carbsG.trim() ? parseFloat(carbsG) : null,
      fat_g: fatG.trim() ? parseFloat(fatG) : null,
    };

    let saveError;
    if (product) {
      ({ error: saveError } = await supabase.from("products").update(payload).eq("id", product.id));
    } else {
      let maxSortQuery = supabase.from("products").select("sort_order");
      maxSortQuery = payload.category_id
        ? maxSortQuery.eq("category_id", payload.category_id)
        : maxSortQuery.is("category_id", null);
      const { data: maxRow } = await maxSortQuery
        .order("sort_order", { ascending: false })
        .limit(1)
        .maybeSingle();
      const nextSort = (maxRow?.sort_order ?? -1) + 1;
      ({ error: saveError } = await supabase
        .from("products")
        .insert({ ...payload, sort_order: nextSort, restaurant_id: restaurant.id }));
    }

    setSaving(false);
    if (saveError) {
      setError("Kaydedilemedi: " + saveError.message);
      return;
    }
    const previousUrl = product?.image_url;
    if (previousUrl && previousUrl !== payload.image_url) {
      deleteMenuImage(supabase, previousUrl);
    }
    onSaved();
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 sm:items-center">
      <div
        ref={dialogRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-label={product ? "Ürünü Düzenle" : "Yeni Ürün"}
        className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-t-2xl bg-card outline-none sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-border p-4">
          <h2 className="text-lg font-bold">{product ? "Ürünü Düzenle" : "Yeni Ürün"}</h2>
          <button onClick={onClose} aria-label="Kapat" className="text-muted-foreground">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          <div className="flex flex-col gap-4">
            <div>
              <p className="mb-2 text-sm font-medium">Görsel</p>
              <p className="mb-2 text-xs text-muted-foreground">
                Müşteri menüsünde ürünün yanında görünecek fotoğraf.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                {imageUrl ? (
                  <Image src={imageUrl} alt="" width={72} height={72} draggable={false} className="size-18 shrink-0 rounded-xl object-cover" />
                ) : (
                  <div className="flex size-18 shrink-0 items-center justify-center rounded-xl bg-muted text-muted-foreground">
                    <Upload size={20} />
                  </div>
                )}
                <div className="flex flex-col gap-2">
                  <button
                    onClick={() => fileInputRef.current?.click()}
                    disabled={uploading}
                    className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium disabled:opacity-50"
                  >
                    {uploading ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}
                    {uploading ? "Yükleniyor..." : "Görsel Yükle"}
                  </button>
                  {imageUrl && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        onClick={() => setViewingImage(true)}
                        className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium"
                      >
                        <Eye size={15} /> Görüntüle
                      </button>
                      <button
                        onClick={() => setRecropUrl(imageUrl)}
                        className="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-medium"
                      >
                        <Crop size={15} /> Düzenle
                      </button>
                    </div>
                  )}
                </div>
                <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleFileChange} />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">Ürün adı (Türkçe) *</label>
                <input
                  value={nameTr}
                  onChange={(e) => setNameTr(e.target.value)}
                  placeholder="ör. Mercimek Çorbası"
                  className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">Ürün adı (İngilizce)</label>
                <input
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="e.g. Lentil Soup"
                  className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">Ürün adı (Rusça)</label>
                <input
                  value={nameRu}
                  onChange={(e) => setNameRu(e.target.value)}
                  placeholder="напр. Чечевичный суп"
                  className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">Ürün adı (Almanca)</label>
                <input
                  value={nameDe}
                  onChange={(e) => setNameDe(e.target.value)}
                  placeholder="z.B. Linsensuppe"
                  className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs text-muted-foreground">Menüde isim altında görünür.</p>
              <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">Açıklama (Türkçe)</label>
                <textarea
                  value={descTr}
                  onChange={(e) => setDescTr(e.target.value)}
                  placeholder="Kısa tanıtım cümlesi (ör. sunum şekli, lezzet)"
                  rows={2}
                  className="h-16 w-full min-w-0 resize-none overflow-y-auto rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">Açıklama (İngilizce)</label>
                <textarea
                  value={descEn}
                  onChange={(e) => setDescEn(e.target.value)}
                  placeholder="Short description (presentation, flavor, etc.)"
                  rows={2}
                  className="h-16 w-full min-w-0 resize-none overflow-y-auto rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">Açıklama (Rusça)</label>
                <textarea
                  value={descRu}
                  onChange={(e) => setDescRu(e.target.value)}
                  placeholder="Краткое описание блюда"
                  rows={2}
                  className="h-16 w-full min-w-0 resize-none overflow-y-auto rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">Açıklama (Almanca)</label>
                <textarea
                  value={descDe}
                  onChange={(e) => setDescDe(e.target.value)}
                  placeholder="Kurze Beschreibung des Gerichts"
                  rows={2}
                  className="h-16 w-full min-w-0 resize-none overflow-y-auto rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              </div>
            </div>

            <div>
              <p className="mb-2 text-xs text-muted-foreground">Malzeme listesi, detay ekranında ayrı gösterilir.</p>
              <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">İçindekiler (Türkçe)</label>
                <textarea
                  value={ingrTr}
                  onChange={(e) => setIngrTr(e.target.value)}
                  placeholder="ör. Kırmızı mercimek, soğan, tereyağı, nane"
                  rows={2}
                  className="h-16 w-full min-w-0 resize-none overflow-y-auto rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">İçindekiler (İngilizce)</label>
                <textarea
                  value={ingrEn}
                  onChange={(e) => setIngrEn(e.target.value)}
                  placeholder="e.g. Red lentils, onion, butter, mint"
                  rows={2}
                  className="h-16 w-full min-w-0 resize-none overflow-y-auto rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">İçindekiler (Rusça)</label>
                <textarea
                  value={ingrRu}
                  onChange={(e) => setIngrRu(e.target.value)}
                  placeholder="напр. Красная чечевица, лук, масло, мята"
                  rows={2}
                  className="h-16 w-full min-w-0 resize-none overflow-y-auto rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">İçindekiler (Almanca)</label>
                <textarea
                  value={ingrDe}
                  onChange={(e) => setIngrDe(e.target.value)}
                  placeholder="z.B. Rote Linsen, Zwiebel, Butter, Minze"
                  rows={2}
                  className="h-16 w-full min-w-0 resize-none overflow-y-auto rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">Fiyat *</label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="0.00"
                  className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                />
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-muted-foreground">Kategori</label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                >
                  <option value="">Kategorisiz</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name.tr}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <p className="mb-1 text-sm font-medium">Besin Değerleri</p>
              <p className="mb-2 text-xs text-muted-foreground">
                İsteğe bağlıdır; girilirse müşteri menüsünde ürünle birlikte gösterilir.
              </p>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-muted-foreground">Kalori (kcal)</label>
                  <input
                    type="number"
                    step="1"
                    min="0"
                    value={calories}
                    onChange={(e) => setCalories(e.target.value)}
                    placeholder="320"
                    className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-muted-foreground">Protein (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={proteinG}
                    onChange={(e) => setProteinG(e.target.value)}
                    placeholder="12"
                    className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-muted-foreground">Karbonhidrat (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={carbsG}
                    onChange={(e) => setCarbsG(e.target.value)}
                    placeholder="40"
                    className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-medium text-muted-foreground">Yağ (g)</label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    value={fatG}
                    onChange={(e) => setFatG(e.target.value)}
                    placeholder="10"
                    className="w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none ring-accent/30 focus:ring-2"
                  />
                </div>
              </div>
            </div>

            <div>
              <p className="mb-1 text-sm font-medium">Etiketler</p>
              <p className="mb-2 text-xs text-muted-foreground">
                Müşterilere ürün hakkında hızlı bilgi verir (diyet/alerjen, öne çıkarma). Etiketleri
                Etiketler sayfasından yönetebilirsiniz.
              </p>
              {tags.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {tags.map((tag) => {
                    const active = tagIds.includes(tag.id);
                    return (
                      <button
                        key={tag.id}
                        onClick={() => toggleTag(tag.id)}
                        className="chip"
                        style={
                          active
                            ? { borderColor: "transparent", background: tag.color, color: "#ffffff" }
                            : { borderColor: tag.color, color: tag.color }
                        }
                      >
                        <span>{tag.emoji}</span>
                        {tag.name.tr}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">Henüz etiket eklenmedi.</p>
              )}
            </div>

            {allergens.length > 0 && (
              <div>
                <p className="mb-1 text-sm font-medium">Alerjenler</p>
                <p className="mb-2 text-xs text-muted-foreground">
                  Bu üründe bulunan alerjenleri işaretleyin. Yönetimi Alerjenler sayfasından yapabilirsiniz.
                </p>
                <div className="flex flex-wrap gap-2">
                  {allergens.map((a) => {
                    const active = allergenIds.includes(a.id);
                    return (
                      <button
                        key={a.id}
                        onClick={() => toggleAllergen(a.id)}
                        className="chip"
                        style={
                          active
                            ? { borderColor: "transparent", background: a.color, color: "#ffffff" }
                            : { borderColor: a.color, color: a.color }
                        }
                      >
                        <span className="size-2 rounded-full" style={{ background: active ? "#ffffff" : a.color }} />
                        {a.name.tr}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {error && <p className="text-sm text-red-600">{error}</p>}
          </div>
        </div>

        <div className="flex gap-2 border-t border-border p-4">
          <button
            onClick={handleSave}
            disabled={saving || uploading}
            className="flex-1 rounded-lg accent-gradient px-4 py-2.5 text-sm font-semibold text-accent-foreground disabled:opacity-50"
          >
            {saving ? "Kaydediliyor..." : "Kaydet"}
          </button>
          <button onClick={onClose} className="rounded-lg border border-border px-4 py-2.5 text-sm font-medium">
            Vazgeç
          </button>
        </div>
      </div>

      {(cropFile || recropUrl) && (
        <ImageCropModal
          source={cropFile ?? recropUrl!}
          aspect={1}
          onCancel={() => {
            setCropFile(null);
            setRecropUrl(null);
          }}
          onCropped={handleCropped}
        />
      )}

      {viewingImage && imageUrl && (
        <ImageViewerModal src={imageUrl} onClose={() => setViewingImage(false)} />
      )}
    </div>
  );
}
