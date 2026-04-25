"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { authRoutes } from "../../api";
import { LoginPayload } from "../../api/types/auth";
import { notifyError, notifySuccess } from "../../lib/notifications";
import { useAuth } from "../../contexts/auth-context";

export const useLogin = () => {
  const router = useRouter();
  const { setSession } = useAuth();

  return useMutation({
    mutationFn: async (payload: LoginPayload) => {
      const { data } = await authRoutes.login(payload);
      return data;
    },
    onSuccess: (data) => {
      const token = data?.responseData?.access_token;
      const user = data?.responseData?.user;

      if (!token || !user) {
        notifyError(
          new Error("Login response missing access token or user."),
          "Login failed"
        );
        return;
      }

      setSession({
        user,
        token,
        refreshToken: data.responseData.refresh_token,
      });

      notifySuccess(data.responseMessage ?? "Welcome back!", "Signed in");
      router.push("/dashboard");
    },
    onError: (error) => {
      notifyError(error, "Sign-in failed");
    },
  });
};
