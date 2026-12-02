/**
 * The public site's pages, in menu order. The header, the footer and the
 * list of pages that load signed out (src/lib/axios-config.ts) all read
 * from here, so a new page can't be left off one of them.
 */
export const SITE_NAV = [
  { href: "/how-it-works", label: "How it works" },
  { href: "/who-its-for", label: "Who it's for" },
  { href: "/fees", label: "Fees" },
  { href: "/security", label: "Security" },
  { href: "/faq", label: "FAQ" },
] as const;

export const CONTACT_PATH = "/contact";

/** Pages that open on a dark section, so the header starts light-on-dark.
 *  Dark sections carry `data-header="dark"`. */
export const DARK_TOP_PATHS = ["/"];

/** Every page of the public site, home included. */
export const SITE_PATHS: string[] = [
  "/",
  ...SITE_NAV.map((page) => page.href),
  CONTACT_PATH,
];

/** Where the contact page sends messages. Unset, it shows no form. */
export const CONTACT_EMAIL =
  process.env.NEXT_PUBLIC_CONTACT_EMAIL?.trim() || null;
