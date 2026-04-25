import { api } from "../../lib/axios-config";
import { ApiResponse } from "../types/common";
import { AppNotification } from "../types/notifications";

export const notificationRoutes = {
  list: () => api.get<ApiResponse<AppNotification[]>>("/notifications"),

  markRead: (id: string) =>
    api.patch<ApiResponse<AppNotification>>(`/notifications/${id}/read`),

  markAllRead: () =>
    api.patch<ApiResponse<null>>("/notifications/mark-all-read"),
};
