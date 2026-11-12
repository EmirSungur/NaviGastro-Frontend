import { parseUsersParams } from "@/components/superadmin/panelUrl";
import UsersView from "@/components/superadmin/UsersView";
import * as superAdminService from "@/services/superAdminService.server";

export const revalidate = 0;

export default async function SuperAdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = parseUsersParams(await searchParams);
  const page = await superAdminService.listUsersServer(params);
  return <UsersView initialPage={page} initialParams={params} />;
}
