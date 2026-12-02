/**
 * The one rule for a new password (backend batch 3B, `PASSWORD_TOO_WEAK`):
 * at least 8 characters, with an upper-case letter, a lower-case letter and
 * a digit. The same everywhere a password is set: from an emailed link, in
 * Settings, and the warehouse desk's shared password.
 */

/** What to say when a new password breaks the rule. */
export const PASSWORD_RULE_MESSAGE =
  "Use at least 8 characters, with an upper-case letter, a lower-case letter and a number.";

/** The rule's parts, for the checklist under a new-password field. */
export const PASSWORD_RULE_PARTS: {
  label: string;
  test: (password: string) => boolean;
}[] = [
  { label: "At least 8 characters", test: (v) => v.length >= 8 },
  { label: "An upper-case letter", test: (v) => /[A-Z]/.test(v) },
  { label: "A lower-case letter", test: (v) => /[a-z]/.test(v) },
  { label: "A number", test: (v) => /\d/.test(v) },
];

export const meetsPasswordRule = (password: string): boolean =>
  PASSWORD_RULE_PARTS.every((part) => part.test(password));

/** The rule's message when `password` breaks it, else null (for form
 *  validators). */
export const passwordRuleError = (password: string): string | null =>
  meetsPasswordRule(password) ? null : PASSWORD_RULE_MESSAGE;
