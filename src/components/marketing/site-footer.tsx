import Link from "next/link";

import { CONTACT_PATH, SITE_NAV } from "../../config/site-pages";
import { AllBlueLogo } from "../shared/icons";
import { Container } from "./ui";

const COLUMNS = [
  { title: "Product", links: SITE_NAV.filter((p) => p.href !== "/faq") },
  {
    title: "Support",
    links: [
      { href: "/faq", label: "FAQ" },
      { href: CONTACT_PATH, label: "Contact" },
    ],
  },
  {
    title: "Account",
    links: [
      { href: "/sign-in", label: "Sign in" },
      { href: "/warehouse-sign-in", label: "Warehouse desk sign-in" },
      { href: "/forgot-password", label: "Forgot your password?" },
    ],
  },
];

export const SiteFooter = () => (
  <footer className="border-t border-gray-200/80 bg-gray-50">
    <Container className="grid grid-cols-2 gap-x-6 gap-y-10 py-14 md:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
      <div className="col-span-2 md:col-span-1">
        <AllBlueLogo width="100" height="50" className="-my-2 -ml-1" />
        <p className="mt-4 max-w-xs text-[14px] leading-relaxed text-gray-500">
          Digital warehouse receipts for stored commodity, kept on one record
          by depositors, warehouses and banks.
        </p>
      </div>
      {COLUMNS.map((col) => (
        <nav key={col.title} aria-label={col.title}>
          <p className="text-[13px] font-medium text-gray-900">{col.title}</p>
          <ul className="mt-4 flex flex-col gap-3">
            {col.links.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="text-[14px] text-gray-500 transition-colors hover:text-gray-900"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </Container>
    <Container>
      <div className="flex flex-col gap-2 border-t border-gray-200/80 py-6 text-[13px] text-gray-500 sm:flex-row sm:items-center sm:justify-between">
        <p>© {new Date().getFullYear()} SecureStore</p>
        <p>Screens and receipts shown on this site use example data.</p>
      </div>
    </Container>
  </footer>
);
