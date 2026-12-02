import { AxiosError } from "axios";

/**
 * Whether a failed query is worth asking again: only when there was no
 * answer (offline, a timeout) or the server was briefly unable (408, 5xx),
 * and at most twice; a busy database (503) once. A 403 or 404 won't change
 * on a retry, and a 429 means "slow down", so neither is retried (R-28,
 * the backend's batch 3A).
 */
export const shouldRetryQuery = (failureCount: number, error: unknown) => {
  if (!(error instanceof AxiosError)) return false;
  const status = error.response?.status;
  if (!status) return failureCount < 2;
  if (status === 503) return failureCount < 1;
  if (status >= 500 || status === 408) return failureCount < 2;
  return false;
};
