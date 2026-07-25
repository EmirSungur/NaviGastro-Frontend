import type { SupabaseClient } from "@supabase/supabase-js";

const PUBLIC_PATH_MARKER = "/storage/v1/object/public/menu-images/";

export function menuImagePathFromUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  const idx = url.indexOf(PUBLIC_PATH_MARKER);
  if (idx === -1) return null;
  return url.slice(idx + PUBLIC_PATH_MARKER.length);
}

export async function deleteMenuImage(supabase: SupabaseClient, url: string | null | undefined) {
  const path = menuImagePathFromUrl(url);
  if (!path) return;
  await supabase.storage.from("menu-images").remove([path]);
}
