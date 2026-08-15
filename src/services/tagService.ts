import type { LocalizedText, Tag } from "@/lib/types";
import { apiFetch } from "./apiClient";
import type { TagDto } from "./backendTypes";
import { mapTag } from "./mappers";
import { revalidateMenu } from "./revalidateMenu";

export interface TagWritePayload {
  name: LocalizedText;
  emoji?: string;
  color?: string;
  is_quick_filter?: boolean;
  sort_order?: number;
}

function toRequestBody(payload: TagWritePayload) {
  return {
    name: payload.name,
    emoji: payload.emoji,
    color: payload.color,
    isQuickFilter: payload.is_quick_filter,
    sortOrder: payload.sort_order,
  };
}

export async function list(slug: string): Promise<Tag[]> {
  const dtos = await apiFetch<TagDto[]>(`/admin/${slug}/tags`);
  return dtos.map(mapTag);
}

export async function create(slug: string, payload: TagWritePayload): Promise<Tag> {
  const dto = await apiFetch<TagDto>(`/admin/${slug}/tags`, {
    method: "POST",
    body: JSON.stringify(toRequestBody(payload)),
  });
  await revalidateMenu(slug);
  return mapTag(dto);
}

export async function update(slug: string, id: string, payload: TagWritePayload): Promise<Tag> {
  const dto = await apiFetch<TagDto>(`/admin/${slug}/tags/${id}`, {
    method: "PUT",
    body: JSON.stringify(toRequestBody(payload)),
  });
  await revalidateMenu(slug);
  return mapTag(dto);
}

export async function remove(slug: string, id: string): Promise<void> {
  await apiFetch<void>(`/admin/${slug}/tags/${id}`, { method: "DELETE" });
  await revalidateMenu(slug);
}

export async function reorder(slug: string, orderedIds: string[]): Promise<void> {
  await apiFetch<void>(`/admin/${slug}/tags/reorder`, {
    method: "POST",
    body: JSON.stringify({ orderedIds }),
  });
  await revalidateMenu(slug);
}
