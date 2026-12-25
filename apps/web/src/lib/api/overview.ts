import { apiRequest, getApiMode } from "@/lib/api/client";
import { NOTIFICATIONS_FIXTURE, OVERVIEW_FIXTURE } from "@/lib/fixtures/overview";
import type {
  NotificationItem,
  OverviewDashboardData,
} from "@/lib/types/platform";

export async function fetchOverviewDashboard(options: {
  organizationId: string;
  token?: string;
  signal?: AbortSignal;
}): Promise<OverviewDashboardData> {
  if (getApiMode() === "mock") {
    return OVERVIEW_FIXTURE;
  }

  return apiRequest<OverviewDashboardData>(
    `/overview?organization_id=${encodeURIComponent(options.organizationId)}`,
    {
      method: "GET",
      token: options.token,
      signal: options.signal,
    },
  );
}

export async function fetchNotifications(options: {
  token?: string;
  signal?: AbortSignal;
}): Promise<NotificationItem[]> {
  if (getApiMode() === "mock") {
    return NOTIFICATIONS_FIXTURE;
  }

  return apiRequest<NotificationItem[]>("/notifications", {
    method: "GET",
    token: options.token,
    signal: options.signal,
  });
}
