import { API_ERR } from "../api/types/common";
import { SEC_ERR } from "../api/types/security";
import {
  formatDate,
  formatQty,
  formatQtyUnit,
  formatUnitSingular,
} from "./format";
import { DEPOSIT_DATE_WINDOW_DAYS } from "./deposit-date";
import { PASSWORD_RULE_MESSAGE } from "./password-rule";

/**
 * Our copy for every backend error `code` (secure-store-BE
 * docs/api-error-codes.md). The backend's `message` is developer text that
 * can include ids and statuses and can change, so the UI never shows it for
 * a code listed here.
 */
export type ErrorBody = {
  code?: string;
  field?: string;
  [extra: string]: unknown;
};

type CodeCopy = {
  /** Toast title; replaces the caller's generic "Could not …". */
  title: string;
  /** A function when the text uses the body's extra fields. */
  message: string | ((body: ErrorBody) => string);
  /** Support needs the request id even though this is a 4xx. */
  withReference?: boolean;
  /** The app shows its own screen for this code, so no toast. */
  silent?: boolean;
};

/** `clientCode` → "client code", `slug` → "slug". */
const humanizeField = (field: string) =>
  field
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .toLowerCase();

const str = (v: unknown) =>
  typeof v === "string" || typeof v === "number" ? String(v) : null;

/** A `retryAfterSeconds` in words: "a minute", "12 minutes", "2 hours",
 *  "a day". PIN locks now grow to a day; rate limits are minutes. */
const waitText = (seconds: unknown, fallback = "a few minutes") => {
  if (typeof seconds !== "number" || seconds <= 0) return fallback;
  const minutes = Math.ceil(seconds / 60);
  if (minutes <= 1) return "a minute";
  if (minutes < 60) return `${minutes} minutes`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return hours === 1 ? "an hour" : `${hours} hours`;
  return "a day";
};

/** VALIDATION_FAILED's fields, as words: "bank account number and contact
 *  email". Nested paths (`directors.0.nin`) name their last part. */
const invalidFields = (errors: unknown): string | null => {
  if (!Array.isArray(errors)) return null;
  const names = errors
    .map((e) =>
      e && typeof e === "object" && typeof (e as { field?: unknown }).field === "string"
        ? humanizeField(
            String((e as { field: string }).field)
              .split(".")
              .filter((part) => !/^\d+$/.test(part))
              .pop() ?? "",
          )
        : null,
    )
    .filter((n): n is string => Boolean(n));
  const unique = [...new Set(names)];
  if (unique.length === 0) return null;
  return unique.length === 1
    ? unique[0]
    : `${unique.slice(0, -1).join(", ")} and ${unique[unique.length - 1]}`;
};

/** A parameter name mid-sentence: "Foreign matter" → "foreign matter",
 *  acronyms ("TDS") kept. */
const midSentence = (name: string) =>
  /^[A-Z][a-z]/.test(name) ? name.charAt(0).toLowerCase() + name.slice(1) : name;

/** DEPOSIT_FAILS_GRADING's `failingParameters` as
 *  "Moisture and foreign matter". */
export const failingParameterList = (names: unknown): string | null => {
  const list = Array.isArray(names)
    ? names.filter((n): n is string => typeof n === "string" && n.trim() !== "")
    : [];
  if (list.length === 0) return null;
  const words = list.map((n, i) => (i === 0 ? n : midSentence(n)));
  return words.length === 1
    ? words[0]
    : `${words.slice(0, -1).join(", ")} and ${words[words.length - 1]}`;
};

const LIEN_CHANGED: CodeCopy = {
  title: "A lien changed",
  message:
    "A lien in this request changed in the meantime, so nothing was released.",
};

const COPY: Record<string, CodeCopy> = {
  /* ── Any endpoint ─────────────────────────────────────────────────── */
  [API_ERR.ALREADY_EXISTS]: {
    title: "Already in use",
    message: (b) =>
      b.field
        ? `That ${humanizeField(b.field)} is already in use.`
        : "A record with these details already exists.",
  },
  [API_ERR.NOT_FOUND]: {
    title: "No longer there",
    message: "It may have been removed in the meantime. Nothing was changed.",
  },
  [API_ERR.INVALID_REQUEST]: {
    title: "Something isn't valid",
    message: "A value in this request isn't valid. Check it and try again.",
  },
  [API_ERR.RELATED_RECORD_CONFLICT]: {
    title: "Linked record conflict",
    message:
      "This is linked to a record that's missing or still in use, so it can't be changed.",
  },
  [API_ERR.CONCURRENT_UPDATE]: {
    title: "Changed at the same time",
    message: "Someone else changed this at the same moment. Please try again.",
  },
  [API_ERR.VALUE_TOO_LONG]: {
    title: "Too long",
    message: "One of the values is too long. Shorten it and try again.",
  },
  [API_ERR.RATE_LIMITED]: {
    title: "Too many attempts",
    message: (b) =>
      `For your security, this is paused for now. Try again in ${waitText(b.retryAfterSeconds)}.`,
  },
  [API_ERR.SERVICE_BUSY]: {
    title: "SecureStore is busy",
    message: "Nothing was changed. Please try again in a moment.",
  },
  [API_ERR.VALIDATION_FAILED]: {
    title: "Check the details",
    message: (b) => {
      const fields = invalidFields(b.errors);
      return fields
        ? `Check the ${fields}: ${fields.includes(" and ") ? "they aren't" : "it isn't"} filled in the way it needs to be.`
        : "Some of the details aren't filled in the way they need to be. Check them and try again.";
    },
  },
  [API_ERR.PAYLOAD_TOO_LARGE]: {
    title: "Too large to send",
    message: "That's more than SecureStore takes in one go. Try a smaller file.",
  },
  [API_ERR.UNSUPPORTED_MEDIA_TYPE]: {
    title: "Format not supported",
    message: "That format isn't supported. Try a different file.",
  },
  [API_ERR.INVALID_REQUEST_BODY]: {
    title: "Couldn't send that",
    message: "Something went wrong sending this. Please try again.",
  },
  [API_ERR.NOT_IMPLEMENTED]: {
    title: "Not available yet",
    message: "This isn't available yet.",
  },
  [API_ERR.IDEMPOTENCY_IN_PROGRESS]: {
    title: "Still going through",
    message:
      "Your first try is still being processed. Wait a moment, then check the list before trying again.",
  },
  [API_ERR.IDEMPOTENCY_KEY_REUSED]: {
    title: "Already sent",
    message:
      "This was already sent with different details. Check whether it went through before trying again.",
  },
  [API_ERR.IDEMPOTENCY_KEY_INVALID]: {
    title: "Couldn't send that",
    message: "Something went wrong sending this. Please try again.",
  },

  /* ── Sign-in and accounts ─────────────────────────────────────────── */
  [API_ERR.TENANT_SUSPENDED]: {
    title: "Organisation suspended",
    message:
      "Your organisation's access to SecureStore is suspended. Contact the platform administrator.",
  },
  [API_ERR.USER_INACTIVE]: {
    title: "Account disabled",
    message: "This account has been disabled. Contact your administrator.",
  },
  [API_ERR.ORG_OFFBOARDED]: {
    title: "Organisation offboarded",
    message:
      "You can no longer sign in with this account. If you think this is a mistake, contact the platform administrator.",
    silent: true,
  },
  [API_ERR.CANNOT_DISABLE_SELF]: {
    title: "Can't disable yourself",
    message: "You can't disable your own account. Ask another administrator.",
  },
  [API_ERR.SESSION_EXPIRED]: {
    title: "Signed out",
    message: "Your session has ended. Sign in again to carry on.",
    // Sign-in explains it; a toast on the way there adds nothing.
    silent: true,
  },
  [API_ERR.CONTACT_EMAIL_REQUIRED]: {
    title: "An email address is needed",
    message:
      "Add their email address: it's where we send the link to set their password.",
  },
  [SEC_ERR.PASSWORD_TOO_WEAK]: {
    title: "Choose a stronger password",
    message: PASSWORD_RULE_MESSAGE,
  },
  [SEC_ERR.EMAIL_UNAVAILABLE]: {
    title: "Couldn't send the email",
    message:
      "We couldn't send the email just now. Try again in a minute; an earlier code or link still works.",
  },

  /* ── PIN, OTP and password (outside the inline gate) ──────────────── */
  [SEC_ERR.PIN_FORMAT_INVALID]: {
    title: "Check your PIN",
    message: "Your PIN must be 4 digits.",
  },
  [SEC_ERR.PIN_NOT_SET]: {
    title: "No transaction PIN",
    message: "Set a transaction PIN in Settings first.",
  },
  [SEC_ERR.PIN_ALREADY_SET]: {
    title: "PIN already set",
    message: "You already have a transaction PIN. Change it instead.",
  },
  [SEC_ERR.PIN_REQUIRED]: {
    title: "PIN needed",
    message: "Enter your transaction PIN.",
  },
  [SEC_ERR.PIN_INCORRECT]: {
    title: "Incorrect PIN",
    message: (b) => {
      const left = typeof b.attemptsRemaining === "number" ? b.attemptsRemaining : null;
      return left === null
        ? "That PIN isn't right."
        : `That PIN isn't right. ${left} attempt${left === 1 ? "" : "s"} left before it locks.`;
    },
  },
  [SEC_ERR.PIN_LOCKED]: {
    title: "PIN locked",
    message: (b) =>
      `Too many wrong PINs. Try again in ${waitText(b.retryAfterSeconds, "15 minutes")}.`,
  },
  [SEC_ERR.PIN_REUSED]: {
    title: "Choose a new PIN",
    message: "Your new PIN must be different from the current one.",
  },
  [SEC_ERR.PIN_LOCKED_BY_2FA]: {
    title: "Turn off 2FA first",
    message:
      "Your PIN can't be removed while two-factor authentication is on.",
  },
  [SEC_ERR.OTP_FORMAT_INVALID]: {
    title: "Check the code",
    message: "Enter the 6-digit code.",
  },
  [SEC_ERR.OTP_REQUIRED]: {
    title: "Code needed",
    message: "Enter the one-time code we sent.",
  },
  [SEC_ERR.OTP_INVALID]: {
    title: "Incorrect code",
    message: (b) => {
      const left = typeof b.attemptsRemaining === "number" ? b.attemptsRemaining : null;
      return left === null
        ? "That code isn't right."
        : `That code isn't right. ${left} attempt${left === 1 ? "" : "s"} left.`;
    },
  },
  [SEC_ERR.OTP_EXPIRED]: {
    title: "Code expired",
    message: "Request a new code and try again.",
  },
  [SEC_ERR.OTP_EXHAUSTED]: {
    title: "Too many attempts",
    message: "Request a new code and try again.",
  },
  [SEC_ERR.PASSWORD_REQUIRED]: {
    title: "Password needed",
    message: "Enter your account password.",
  },
  [SEC_ERR.PASSWORD_INCORRECT]: {
    title: "Incorrect password",
    message: "That password isn't right.",
  },

  /* ── Uploaded documents and photos ────────────────────────────────── */
  [API_ERR.FILE_NOT_ACCEPTED]: {
    title: "Upload it again",
    message: "That file couldn't be used. Please upload it again.",
  },
  [API_ERR.FILE_NOT_FOUND]: {
    title: "Upload it again",
    message: "That file couldn't be used. Please upload it again.",
  },
  [API_ERR.INVALID_SUBJECT_USER]: {
    title: "Unknown person",
    message: "That person isn't in your organisation.",
  },

  /* ── Quantities ───────────────────────────────────────────────────── */
  [API_ERR.QUANTITY_PRECISION]: {
    title: "Check the quantity",
    message:
      "Use at most 3 decimal places, and whole numbers for bags and units.",
  },
  [API_ERR.QUANTITY_INVALID]: {
    title: "Check the quantity",
    message: "Enter a quantity above zero.",
  },

  /* ── Clients and deposits ─────────────────────────────────────────── */
  [API_ERR.CLIENT_ALREADY_ATTACHED]: {
    title: "Already attached",
    message: "This client is already attached to this warehouse.",
  },
  [API_ERR.CLIENT_NOT_ATTACHED]: {
    title: "Client not attached",
    message:
      "Attach this client to the warehouse before recording a deposit.",
  },
  [API_ERR.NIN_ALREADY_IN_USE]: {
    title: "NIN already in use",
    message: (b) =>
      str(b.existingClientCode)
        ? `Client ${str(b.existingClientCode)} in your organisation already has this NIN.`
        : "Another client in your organisation already has this NIN.",
  },
  [API_ERR.BVN_ALREADY_IN_USE]: {
    title: "BVN already in use",
    message: (b) =>
      str(b.existingClientCode)
        ? `Client ${str(b.existingClientCode)} in your organisation already has this BVN.`
        : "Another client in your organisation already has this BVN.",
  },
  [API_ERR.RECEIPT_CHANGED]: {
    title: "Receipt changed",
    message:
      "It was approved or changed while you were editing. Open it again to see the latest.",
  },
  [API_ERR.DEPOSIT_FAILS_GRADING]: {
    title: "Doesn't meet the grading standard",
    message: (b) => {
      const failing = failingParameterList(b.failingParameters);
      return failing
        ? `${failing} ${Array.isArray(b.failingParameters) && b.failingParameters.length > 1 ? "don't" : "doesn't"} meet this commodity's grading standard, so it can't be recorded. Check the measurements.`
        : "The measurements don't meet this commodity's grading standard, so it can't be recorded. Check them.";
    },
  },

  [API_ERR.DEPOSIT_DATE_OUT_OF_RANGE]: {
    title: "Check the deposit date",
    message: (b) =>
      str(b.earliest) && str(b.latest)
        ? `Choose a date from ${formatDate(str(b.earliest))} to ${formatDate(str(b.latest))}.`
        : `A deposit can be dated today or up to ${DEPOSIT_DATE_WINDOW_DAYS} days back, not in the future.`,
  },

  /* ── Approvals ────────────────────────────────────────────────────── */
  [API_ERR.SELF_APPROVAL_NOT_ALLOWED]: {
    title: "Another administrator must approve",
    message:
      "You recorded or confirmed this, so another administrator must approve it.",
  },

  /* ── Withdrawals ──────────────────────────────────────────────────── */
  [API_ERR.PENDING_WITHDRAWAL_EXISTS]: {
    title: "Withdrawal already in progress",
    message:
      "This receipt already has a withdrawal awaiting payment. Resume it instead.",
  },
  [API_ERR.RECEIPT_NOT_ACTIVE]: {
    title: "Receipt no longer active",
    message:
      "It was withdrawn, listed, pledged or sent for approval in the meantime, so this can't go ahead. Nothing was changed.",
  },
  [API_ERR.INSUFFICIENT_AVAILABLE_QUANTITY]: {
    title: "Not enough available",
    message: (b) =>
      str(b.available)
        ? `Only ${formatQtyUnit(str(b.available), str(b.unit))} is available on this receipt right now.`
        : "Not enough is available on this receipt right now.",
  },
  [API_ERR.WITHDRAWAL_NOT_PENDING_PAYMENT]: {
    title: "No longer awaiting payment",
    message:
      "This withdrawal was already confirmed, rejected or expired. Nothing was changed.",
  },
  [API_ERR.WITHDRAWAL_NOT_AWAITING_APPROVAL]: {
    title: "Withdrawal already changed",
    message:
      "It was rejected or changed before your approval went through. Nothing was changed.",
  },
  [API_ERR.WITHDRAWAL_NOT_REJECTABLE]: {
    title: "Withdrawal already completed",
    message: "A completed withdrawal can't be rejected.",
  },
  [API_ERR.STORAGE_FEE_POLICY_MISSING]: {
    title: "Storage fees not set up",
    message:
      "Storage fees aren't set up for this commodity at this warehouse, so this can't go ahead. The organisation's tenant admin needs to add a fee policy.",
  },
  [API_ERR.FEE_POLICY_UNIT_MISMATCH]: {
    title: "Fee can't price this commodity",
    message:
      "The storage fee can't price this commodity: a per-tonne or per-bag fee needs its bag weight or density, and items counted in units or metres need a flat rate.",
  },
  [API_ERR.WITHDRAWAL_NOT_APPROVED]: {
    title: "Not ready for dispatch",
    message:
      "This withdrawal was rejected or already dispatched. Nothing was changed.",
  },

  /* ── Pledges ──────────────────────────────────────────────────────── */
  [API_ERR.RECEIPT_NOT_PLEDGEABLE]: {
    title: "Can't pledge this receipt",
    message: "This receipt can't be pledged in its current state.",
  },
  [API_ERR.INSUFFICIENT_AVAILABLE_VOLUME]: {
    title: "Not enough available",
    message: (b) =>
      str(b.available)
        ? `Only ${formatQty(str(b.available))} is available to pledge on this receipt.`
        : "Not enough of this receipt is available to pledge.",
  },
  [API_ERR.FINANCIER_NOT_ONBOARDED]: {
    title: "Bank not onboarded here",
    message:
      "This bank isn't onboarded at this warehouse, so the pledge can't go ahead.",
  },
  [API_ERR.PLEDGE_NOT_PENDING]: {
    title: "Pledge already decided",
    message:
      "It was accepted, rejected, cancelled or expired before this went through. Nothing was changed.",
  },
  [API_ERR.PLEDGE_EXPIRED]: {
    title: "Pledge expired",
    message: "This pledge has expired, so it can't be accepted.",
  },
  [API_ERR.PLEDGE_INTERNAL_STATE_ERROR]: {
    title: "Pledge needs support",
    message:
      "This pledge's record is inconsistent. Contact support and quote the reference.",
    withReference: true,
  },
  [API_ERR.NO_PRICE_ON_FILE]: {
    title: "No price yet",
    message: "There's no reference price for this commodity yet.",
  },

  /* ── Release requests and liens ───────────────────────────────────── */
  [API_ERR.DUPLICATE_LIEN_LINES]: {
    title: "Each lien only once",
    message: "Each lien can appear only once in a release request.",
  },
  [API_ERR.LIEN_NOT_FOUND]: LIEN_CHANGED,
  [API_ERR.LIEN_NOT_ACTIVE]: LIEN_CHANGED,
  [API_ERR.QUANTITY_EXCEEDS_LIEN]: LIEN_CHANGED,
  [API_ERR.LIEN_FINANCIER_MISMATCH]: {
    title: "Different bank",
    message: "One of these liens belongs to a different bank.",
  },
  [API_ERR.RELEASE_ALREADY_PENDING]: {
    title: "Release already requested",
    message:
      "Part of a lien in this request is already in another pending request. The highlighted line shows what's left.",
  },
  [API_ERR.RELEASE_REQUEST_NOT_PENDING]: {
    title: "Request already decided",
    message:
      "This release request was approved, rejected or cancelled before this went through. Nothing was changed.",
  },
  [API_ERR.LIEN_ALREADY_RELEASED]: {
    title: "Already released",
    message: "This lien was already released. Nothing was changed.",
  },

  /* ── Banks and warehouse links ────────────────────────────────────── */
  [API_ERR.FINANCIER_ORG_SUSPENDED]: {
    title: "Organisation suspended",
    message:
      "Your organisation is suspended, so this can't be done for now. Contact the platform administrator.",
  },
  [API_ERR.FINANCIER_ORG_NAME_TAKEN]: {
    title: "Name taken",
    message: "A bank with this name already exists.",
  },
  [API_ERR.WAREHOUSE_LINK_ALREADY_PENDING]: {
    title: "Request already pending",
    message: "A request for this warehouse is already awaiting approval.",
  },
  [API_ERR.WAREHOUSE_LINK_ALREADY_ACTIVE]: {
    title: "Already onboarded",
    message: "This warehouse is already onboarded with your bank.",
  },
  [API_ERR.LINK_NOT_PENDING]: {
    title: "Request already decided",
    message: "This onboarding request was already approved or rejected.",
  },
  [API_ERR.LINK_NOT_ACTIVE]: {
    title: "Already offboarded",
    message: "Your organisation is no longer onboarded at this warehouse.",
  },
  [API_ERR.ACTIVE_LIENS_EXIST]: {
    title: "Liens still active",
    message: (b) => {
      const n = typeof b.activeLienCount === "number" ? b.activeLienCount : null;
      return n === null
        ? "Liens still hold goods, so this can't be offboarded yet."
        : `${n} lien${n === 1 ? " still holds" : "s still hold"} goods, so this can't be offboarded yet.`;
    },
  },

  /* ── Trades and loans ─────────────────────────────────────────────── */
  [API_ERR.TRADE_NOT_LISTED]: {
    title: "No longer listed",
    message: "It sold, was taken down or its listing ended first. Nothing was changed.",
  },
  [API_ERR.LOAN_STATE_CHANGED]: {
    title: "Loan already changed",
    message: "This loan was decided or changed first. Nothing was changed.",
  },

  /* ── Warehouses, managers and grading ─────────────────────────────── */
  [API_ERR.INVALID_MANAGER_IDS]: {
    title: "Only active managers",
    message:
      "Some of the selected managers aren't active warehouse managers in your organisation.",
  },
  [API_ERR.COMMODITY_UNIT_LOCKED]: {
    title: "Unit locked",
    message: "This commodity already has receipts, so its unit can't change.",
  },
  [API_ERR.PRICE_UNIT_MISMATCH]: {
    title: "Use the commodity's unit",
    message: (b) =>
      str(b.expectedUnit)
        ? `Set the price per ${formatUnitSingular(str(b.expectedUnit))}, the commodity's own unit.`
        : "Set the price per the commodity's own unit.",
  },
  [API_ERR.PRICE_DATE_IN_PAST]: {
    title: "Pick today or a later date",
    message:
      "A price can't start in the past. Leave the date blank to start it now.",
  },
  [API_ERR.PRICE_ALREADY_EFFECTIVE]: {
    title: "Price already in effect",
    message:
      "It started before it could be cancelled, so it stays in the history. Set a new price instead.",
  },
  [API_ERR.COMMODITY_GRADES_LOCKED]: {
    title: "Grades locked",
    message:
      "This commodity already has grading parameters, so its number of grades can't change.",
  },

  /* ── Organisations ────────────────────────────────────────────────── */
  [API_ERR.TENANT_NAME_TAKEN]: {
    title: "Name taken",
    message: "An organisation with this name already exists.",
  },
  [API_ERR.TENANT_SLUG_TAKEN]: {
    title: "Slug taken",
    message: "This workspace slug is taken. Try another.",
  },
  [API_ERR.INTERNAL_TENANT_CANNOT_BE_SUSPENDED]: {
    title: "Can't suspend",
    message: "SecureStore's own organisation can't be suspended.",
  },
};

/** Our text for a code, or null when the code isn't one we know. */
export const messageForCode = (
  code: string | null | undefined,
  /** The error body, for codes whose copy uses its extra fields. */
  body: object = {}
): string | null => {
  const copy = code ? COPY[code] : undefined;
  if (!copy) return null;
  return typeof copy.message === "function"
    ? copy.message(body as ErrorBody)
    : copy.message;
};

export const titleForCode = (code: string | null | undefined): string | null =>
  (code && COPY[code]?.title) || null;

/** Codes an app-level screen handles (offboarded). */
export const isSilentCode = (code: string | null | undefined): boolean =>
  Boolean(code && COPY[code]?.silent);

export const needsReference = (code: string | null | undefined): boolean =>
  Boolean(code && COPY[code]?.withReference);
