import { api } from "../../lib/axios-config";
import { ApiResponse } from "../types/common";
import {
  ChangePasswordPayload,
  ChangePasswordResponse,
  MeProfile,
  UpdateUserPayload,
  UserPreferences,
} from "../types/users";

export const userRoutes = {
  me: () => api.get<ApiResponse<MeProfile>>("/users/me"),

  updateMe: (data: UpdateUserPayload) =>
    api.patch<ApiResponse<MeProfile>>("/users/me", data),

  changePassword: (data: ChangePasswordPayload) =>
    api.post<ApiResponse<ChangePasswordResponse>>(
      "/users/me/change-password",
      data
    ),

  getPreferences: () =>
    api.get<ApiResponse<UserPreferences>>("/users/me/preferences"),

  updatePreferences: (data: Partial<UserPreferences>) =>
    api.patch<ApiResponse<UserPreferences>>("/users/me/preferences", data),
};
