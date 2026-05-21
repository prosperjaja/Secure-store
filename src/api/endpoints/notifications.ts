import { api } from "../../lib/axios-config";
import { sanitizeParams } from "../../lib/sanitize-params";
import { ApiResponse } from "../types/common";
import {
  NotificationActionResponse,
  NotificationsListParams,
  NotificationsListResponse,
} from "../types/notifications";

export const notificationRoutes = {
  list: (params?: NotificationsListParams) =>
    api.get<ApiResponse<NotificationsListResponse>>("/notifications", {
      params: sanitizeParams(params),
    }),

  markRead: (id: string) =>
    api.patch<ApiResponse<NotificationActionResponse>>(
      `/notifications/${id}/read`
    ),

  markAllRead: () =>
    api.patch<ApiResponse<NotificationActionResponse>>(
      "/notifications/mark-all-read"
    ),
};
