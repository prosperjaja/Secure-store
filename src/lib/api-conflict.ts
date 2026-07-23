import { AxiosError } from "axios";

/**
 * Structured conflict/validation error from the BE's global exception
 * filter. It forwards any extra keys the throwing service supplied
 * (`code`, `field`, `activeLienCount`, …) as top-level body keys, so we
 * can branch deterministically instead of matching on message text.
 *
 * Body shape: `{ technicalMessage, message, code?, field?, …, status, state }`
 */
export interface ApiConflict {
  code: string;
  /** Payload field the conflict belongs to, when the BE names one. */
  field?: string;
  message?: string;
  /** Present on ACTIVE_LIENS_EXIST refusals. */
  activeLienCount?: number;
}

export const extractApiConflict = (error: unknown): ApiConflict | null => {
  if (!(error instanceof AxiosError)) return null;
  const data = error.response?.data as
    | {
        code?: unknown;
        field?: unknown;
        message?: unknown;
        activeLienCount?: unknown;
      }
    | undefined;
  if (!data || typeof data.code !== "string") return null;

  return {
    code: data.code,
    field: typeof data.field === "string" ? data.field : undefined,
    message: typeof data.message === "string" ? data.message : undefined,
    activeLienCount:
      typeof data.activeLienCount === "number"
        ? data.activeLienCount
        : undefined,
  };
};

/** True when the BE blamed a specific input the form can highlight. */
export const isFieldConflict = (error: unknown): boolean =>
  Boolean(extractApiConflict(error)?.field);
