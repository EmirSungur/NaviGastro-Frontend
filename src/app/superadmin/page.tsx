import OverviewView from "@/components/superadmin/OverviewView";
import { DEFAULT_PARAMS } from "@/components/superadmin/panelConstants";
import * as superAdminService from "@/services/superAdminService.server";

export const revalidate = 0;

export default async function SuperAdminOverviewPage() {
  const recent = await superAdminService.listUsersServer({ ...DEFAULT_PARAMS, size: 5, sort: "lastLogin", dir: "desc" });
  return <OverviewView recentLogins={recent.items} />;
}
