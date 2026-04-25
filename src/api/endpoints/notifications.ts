import { api } from "../../lib/axios-config";
import { ApiResponse } from "../types/common";
import {
  AppNotification,
  NotificationActionResponse,
} from "../types/notifications";

export const notificationRoutes = {
  list: () => api.get<ApiResponse<AppNotification[]>>("/notifications"),

  markRead: (id: string) =>
    api.patch<ApiResponse<NotificationActionResponse>>(
      `/notifications/${id}/read`
    ),

  markAllRead: () =>
    api.patch<ApiResponse<NotificationActionResponse>>(
      "/notifications/mark-all-read"
    ),
};
