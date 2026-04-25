import { ApiUser } from "./auth";

export interface UpdateUserPayload {
  firstName?: string;
  lastName?: string;
  phone?: string;
  avatarUrl?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface UserPreferences {
  emailNotifications: boolean;
  smsNotifications: boolean;
  locale?: string;
  timezone?: string;
}

export type MeProfile = ApiUser;
