export interface AppNotification {
  id: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationActionResponse {
  success: boolean;
  message?: string;
}
