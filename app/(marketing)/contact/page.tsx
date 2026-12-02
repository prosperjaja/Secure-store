import type { Metadata } from "next";
import Link from "next/link";

import { CONTACT_EMAIL } from "@/src/config/site-pages";
import { ContactForm } from "@/src/components/marketing/contact-form";
import { Container, PageHeader } from "@/src/components/marketing/ui";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Talk to the SecureStore team about bringing your warehouses or your lending onto SecureStore.",
};

const ROUTES = [
  {
    title: "Warehouse companies",
    body: "We set up your organisation and its first administrator, who then adds your warehouses, managers, commodities and clients.",
  },
  {
    title: "Banks and lenders",
    body: "We set up your institution and its first user. You then ask to lend at the warehouses you want to work with.",
  },
  {
    title: "Farmers and traders",
    body: "Your account comes from the warehouse that stores your commodity. Ask them to register you, and you'll get an email link to set your password.",
  },
];

const ACCOUNT_LINKS = [
  { href: "/sign-in", label: "Sign in" },
  { href: "/warehouse-sign-in", label: "Warehouse desk sign-in" },
  { href: "/forgot-password", label: "Forgot your password?" },
];

export default function Contact() {
  return (
    <>
      <PageHeader
        eyebrow="Contact"
        title="Talk to our team."
        lead="For warehouse companies and banks who want to bring their business onto SecureStore, and anyone with a question we haven't answered."
      />

      <section aria-label="Get in touch" className="py-16 sm:py-24">
        <Container className="grid items-start gap-14 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-20">
          {CONTACT_EMAIL ? (
            <ContactForm email={CONTACT_EMAIL} />
          ) : (
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-6 text-[15px] leading-relaxed text-gray-600 sm:p-8">
              Our contact details aren&apos;t on this site yet. If you already
              work with a SecureStore warehouse or bank, they can put you in
              touch with us.
            </div>
          )}

          <div className="flex flex-col gap-10">
            <div>
              <h2 className="text-[15px] font-semibold text-gray-900">
                Who to talk to
              </h2>
              <dl className="mt-4 divide-y divide-gray-200 border-y border-gray-200">
                {ROUTES.map((r) => (
                  <div key={r.title} className="py-5">
                    <dt className="text-[16px] font-medium text-gray-900">
                      {r.title}
                    </dt>
                    <dd className="mt-1.5 text-[15px] leading-[1.65] text-gray-600">
                      {r.body}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div>
              <h2 className="text-[15px] font-semibold text-gray-900">
                Already using SecureStore?
              </h2>
              <ul className="mt-4 flex flex-col gap-3">
                {ACCOUNT_LINKS.map((l) => (
                  <li key={l.href}>
                    <Link
                      href={l.href}
                      className="text-[15px] font-medium text-brand-700 underline-offset-4 hover:text-brand-900 hover:underline"
                    >
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Container>
      </section>
    </>
  );
}
