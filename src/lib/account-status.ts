import { AxiosError } from "axios";

import { API_ERR } from "../api/types/common";

/**
 * Sign-in refusals that aren't about the password: the person can't get in
 * until an administrator acts, so the sign-in page explains it instead of
 * a toast. `ORG_OFFBOARDED` also arrives mid-session (403 on bank routes),
 * which signs the user out and lands here with `?reason=offboarded`.
 */
export const ACCOUNT_BLOCKED_CODES: ReadonlySet<string> = new Set([
  API_ERR.ORG_OFFBOARDED,
  API_ERR.TENANT_SUSPENDED,
  API_ERR.USER_INACTIVE,
]);

/** Sign-in answers 401, with no code, for a wrong email or password. */
export const isWrongCredentials = (err: unknown): boolean =>
  err instanceof AxiosError && err.response?.status === 401;
