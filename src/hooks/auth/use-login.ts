"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { authRoutes } from "../../api";
import { LoginPayload } from "../../api/types/auth";
import { errorCode, notifyError, notifySuccess } from "../../lib/notifications";
import {
  ACCOUNT_BLOCKED_CODES,
  isWrongCredentials,
} from "../../lib/account-status";
import { useAuth } from "../../contexts/auth-context";
import { postLoginPath } from "../../lib/session";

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

      // The server's idle limit for this session drives the idle sign-out.
      setSession({
        user: {
          ...user,
          idleTimeoutSeconds: data.responseData.session?.idleTimeoutSeconds,
        },
        token,
      });

      notifySuccess(data.responseMessage ?? "Welcome back!", "Signed in");
      router.push(postLoginPath());
    },
    onError: (error) => {
      // Sign-in shows these on the page itself: offboarded, suspended or
      // disabled (403 with a code), and a wrong email or password (401).
      if (ACCOUNT_BLOCKED_CODES.has(errorCode(error) ?? "")) return;
      if (isWrongCredentials(error)) return;
      notifyError(error, "Sign-in failed");
    },
  });
};
