import { apiFetch } from "./apiClient";

export type UploadContext = "products" | "categories" | "logo" | "cover" | "bg";

/** Kırpılmış görseli backend'e yükler, herkese açık URL döner (eski Supabase Storage upload'ının karşılığı). */
export async function upload(slug: string, context: UploadContext, blob: Blob): Promise<string> {
  const formData = new FormData();
  formData.append("file", blob, "image.jpg");
  const result = await apiFetch<{ url: string }>(`/admin/${slug}/uploads?context=${context}`, {
    method: "POST",
    body: formData,
  });
  return result.url;
}

/** Eski görseli sessizce siler — orijinal deleteMenuImage gibi "best effort", çağıran await etmek zorunda değil. */
export function remove(slug: string, url: string | null | undefined): void {
  if (!url) return;
  apiFetch<void>(`/admin/${slug}/uploads`, {
    method: "DELETE",
    body: JSON.stringify({ url }),
  }).catch(() => {
    // silme başarısız olsa da UI akışını bloklamaya gerek yok
  });
}
