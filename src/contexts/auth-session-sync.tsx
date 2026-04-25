"use client";

import { useMe } from "../hooks/auth/use-me";

/**
 * Null-rendering component that calls /auth/me whenever a token exists,
 * keeping the auth context hydrated with the full user profile.
 */
export const AuthSessionSync = () => {
  useMe();
  return null;
};
