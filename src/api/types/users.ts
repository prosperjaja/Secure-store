export interface UserMe {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  roleId?: string;
  role?: string;
}

export interface UpdateUserPayload {
  firstName?: string;
  lastName?: string;
}

export interface ChangePasswordPayload {
  oldPassword: string;
  newPassword: string;
}

export interface ChangePasswordResponse {
  success: boolean;
  message?: string;
}

export interface UserPreferences {
  emailNotifications: boolean;
  smsNotifications: boolean;
}

export type MeProfile = UserMe;
