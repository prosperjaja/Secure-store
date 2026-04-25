import { api } from "../../lib/axios-config";
import { ApiResponse } from "../types/common";
import {
  ForgotPasswordPayload,
  LoginPayload,
  LoginResponseData,
  MeResponse,
  RefreshTokenPayload,
  RefreshTokenResponseData,
  ResetPasswordPayload,
} from "../types/auth";

export const authRoutes = {
  login: (data: LoginPayload) =>
    api.post<ApiResponse<LoginResponseData>>("/auth/login", data),

  refresh: (data: RefreshTokenPayload) =>
    api.post<ApiResponse<RefreshTokenResponseData>>("/auth/refresh", data),

  logout: () => api.post<ApiResponse<null>>("/auth/logout"),

  forgotPassword: (data: ForgotPasswordPayload) =>
    api.post<ApiResponse<null>>("/auth/forgot-password", data),

  resetPassword: (data: ResetPasswordPayload) =>
    api.post<ApiResponse<null>>("/auth/reset-password", data),

  me: () => api.get<ApiResponse<MeResponse>>("/auth/me"),
};
