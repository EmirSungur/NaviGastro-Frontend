import * as tagService from "@/services/tagService.server";
import { ApiError } from "@/services/apiClient";
import TagsClient from "@/components/admin/TagsClient";

export const revalidate = 0;

export default async function AdminTagsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const tags = await tagService.listServer(slug).catch((err) => {
    if (err instanceof ApiError) return null;
    throw err;
  });
  if (tags === null) return null;

  return <TagsClient initialTags={tags} />;
}
