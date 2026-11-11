import type { Tag } from "@/lib/types";
import { apiFetchServer } from "./apiServer";

export async function listServer(slug: string): Promise<Tag[]> {
  const dtos = await apiFetchServer<Tag[]>(`/admin/${slug}/tags`);
  return dtos;
}
