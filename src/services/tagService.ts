import type { components } from "@/api/schema";
import { toLocalizedMap, type LocalizedText, type Tag } from "@/lib/types";
import { apiFetch } from "./apiClient";
import { revalidateMenu } from "./revalidateMenu";

export interface TagWritePayload {
  name: LocalizedText;
  emoji?: string;
  color?: string;
  isQuickFilter?: boolean;
  sortOrder?: number;
}

function toRequestBody(payload: TagWritePayload): components["schemas"]["TagRequest"] {
  return {
    name: toLocalizedMap(payload.name),
    emoji: payload.emoji,
    color: payload.color,
    isQuickFilter: payload.isQuickFilter,
    sortOrder: payload.sortOrder,
  };
}

export async function list(slug: string): Promise<Tag[]> {
  const dtos = await apiFetch<Tag[]>(`/admin/${slug}/tags`);
  return dtos;
}

export async function create(slug: string, payload: TagWritePayload): Promise<Tag> {
  const dto = await apiFetch<Tag>(`/admin/${slug}/tags`, {
    method: "POST",
    body: JSON.stringify(toRequestBody(payload)),
  });
  await revalidateMenu(slug);
  return dto;
}

export async function update(slug: string, id: string, payload: TagWritePayload): Promise<Tag> {
  const dto = await apiFetch<Tag>(`/admin/${slug}/tags/${id}`, {
    method: "PUT",
    body: JSON.stringify(toRequestBody(payload)),
  });
  await revalidateMenu(slug);
  return dto;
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
