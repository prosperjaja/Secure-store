import type { Metadata } from "next";

import { CtaBand } from "@/src/components/marketing/cta-band";
import { FAQ_GROUPS, FaqList } from "@/src/components/marketing/faq";
import { ArrowLink, Container, PageHeader } from "@/src/components/marketing/ui";

export const metadata: Metadata = {
  title: "FAQ",
  description:
    "Answers about SecureStore accounts, warehouse receipts, selling, loans and liens, storage fees, and security.",
};

export default function Faq() {
  return (
    <>
      <PageHeader
        eyebrow="FAQ"
        title="Questions, answered."
        lead="The short answers to what people ask most. If yours isn't here, our team is happy to help."
      >
        <ArrowLink href="/contact" className="mt-7">
          Ask our team
        </ArrowLink>
      </PageHeader>

      <section aria-label="Questions" className="py-16 sm:py-24">
        <Container className="grid gap-12 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-20">
          <nav aria-label="Topics" className="hidden lg:block">
            <ul className="sticky top-28 flex flex-col gap-1">
              {FAQ_GROUPS.map((g) => (
                <li key={g.id}>
                  <a
                    href={`#${g.id}`}
                    className="block rounded-md py-1.5 text-[14px] text-gray-500 transition-colors hover:text-gray-900"
                  >
                    {g.title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className="flex max-w-3xl flex-col gap-14">
            {FAQ_GROUPS.map((g) => (
              <div key={g.id} id={g.id} className="scroll-mt-24">
                <h2 className="site-heading text-[1.5rem] font-semibold text-gray-900">
                  {g.title}
                </h2>
                <div className="mt-5">
                  <FaqList questions={g.questions} />
                </div>
              </div>
            ))}
          </div>
        </Container>
      </section>

      <CtaBand
        title="Still have a question?"
        body="Our team can help with anything about SecureStore. For your own account, your warehouse can help too."
      />
    </>
  );
}
