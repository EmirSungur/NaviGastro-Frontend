import type { Tag } from "@/lib/types";
import { apiFetchServer } from "./apiServer";
import type { TagDto } from "./backendTypes";
import { mapTag } from "./mappers";

export async function listServer(slug: string): Promise<Tag[]> {
  const dtos = await apiFetchServer<TagDto[]>(`/admin/${slug}/tags`);
  return dtos.map(mapTag);
}
