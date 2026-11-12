import { apiFetch } from "./apiClient";

export type UploadContext = "products" | "categories" | "logo" | "cover" | "bg" | "welcome" | "staff";

/** Kırpılmış görseli backend'e yükler, herkese açık URL döner. */
export async function upload(slug: string, context: UploadContext, blob: Blob): Promise<string> {
  const formData = new FormData();
  formData.append("file", blob, "image.jpg");
  const result = await apiFetch<{ url: string }>(`/admin/${slug}/uploads?context=${context}`, {
    method: "POST",
    body: formData,
  });
  return result.url;
}

/** Eski görseli "best effort" siler — çağıran await etmek zorunda değil. */
export function remove(slug: string, url: string | null | undefined): void {
  if (!url) return;
  apiFetch<void>(`/admin/${slug}/uploads`, {
    method: "DELETE",
    body: JSON.stringify({ url }),
  }).catch(() => {
    // silme başarısız olsa da UI akışını bloklamaya gerek yok
  });
}
