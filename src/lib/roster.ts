import { AxiosError } from "axios";

import { API_ERR } from "../api/types/common";
import { errorCode, notifyError } from "./notifications";

/**
 * Any change to a warehouse's manager roster makes the shared desk password
 * rotate at the next sign-in (BE `managers/warehouse-roster.ts`). Every
 * screen that adds or removes a manager says so with this copy.
 */
export const DESK_PASSWORD_NOTE =
  "The warehouse desk will be asked for a new password at its next sign-in.";

/** The forced change only happens at the next sign-in, by whoever knows the
 *  current password. Resetting the credentials locks the old password out
 *  straight away. */
export const DESK_LOCKOUT_NOTE =
  "Until then the current password still works. To lock someone out straight away, reset the desk password under Warehouse credentials on the warehouse page.";

/** Ids refused with `INVALID_MANAGER_IDS`, or null for any other error. */
export const invalidManagerIds = (error: unknown): string[] | null => {
  if (errorCode(error) !== API_ERR.INVALID_MANAGER_IDS) return null;
  const ids = (error as AxiosError<{ invalidIds?: unknown }>).response?.data
    ?.invalidIds;
  return Array.isArray(ids)
    ? ids.filter((id): id is string => typeof id === "string")
    : [];
};

const listNames = (names: string[]) =>
  names.length <= 1
    ? (names[0] ?? "")
    : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;

/**
 * Toast for a failed roster change. For `INVALID_MANAGER_IDS` it names the
 * managers who aren't active warehouse managers, via `nameOf`.
 */
export const notifyRosterError = (
  error: unknown,
  title: string,
  nameOf?: (id: string) => string | null | undefined
) => {
  const ids = invalidManagerIds(error);
  if (!ids) return notifyError(error, title);

  const names = ids
    .map((id) => nameOf?.(id))
    .filter((n): n is string => Boolean(n && n.trim()));
  if (names.length === 0 || names.length !== ids.length) {
    return notifyError(
      "Only active warehouse managers in your organisation can be assigned. Refresh the list and try again.",
      title
    );
  }
  return notifyError(
    `${listNames(names)} ${
      names.length === 1 ? "isn't an active warehouse manager" : "aren't active warehouse managers"
    } in your organisation. Only active managers can be assigned.`,
    title
  );
};
