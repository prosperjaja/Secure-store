import Link from "next/link";
import { ReactNode } from "react";

import { CONTACT_PATH } from "../../config/site-pages";

type Question = { q: string; a: ReactNode };

export const FAQ_GROUPS: { id: string; title: string; questions: Question[] }[] = [
  {
    id: "getting-started",
    title: "Getting started",
    questions: [
      {
        q: "What is a warehouse receipt?",
        a: "A document of title for commodity held in a warehouse: who owns it, what it is, its grade, how much there is and where it's kept. On SecureStore it's digital, and it updates as the stock is pledged, released, sold or collected.",
      },
      {
        q: "How do I get an account?",
        a: (
          <>
            Accounts are issued, not self-registered. Farmers and traders get
            theirs from the warehouse that stores their commodity. Warehouse
            staff get theirs from their organisation&apos;s administrator.
            Warehouse companies and banks join by{" "}
            <Link href={CONTACT_PATH} className="font-medium text-brand-700 underline-offset-4 hover:underline">
              talking to our team
            </Link>
            . Every new account gets an email link to set its own password.
          </>
        ),
      },
      {
        q: "Which commodities can be stored?",
        a: "Whatever your warehouse's organisation sets up, each with its own grading parameters: grains such as maize, sorghum and paddy rice, legumes such as soybeans, cash crops such as sesame, and inputs such as fertiliser. Stock is receipted by the tonne, the bag or the unit.",
      },
      {
        q: "Does it work on a phone?",
        a: "Yes. SecureStore runs in the browser on phones, tablets and computers, and tables turn into simple cards on small screens.",
      },
    ],
  },
  {
    id: "receipts",
    title: "Receipts and selling",
    questions: [
      {
        q: "Can I pledge only part of a receipt?",
        a: "Yes. The receipt splits: the pledged part goes under lien and the rest stays yours to use. The pieces always add up to what's in store.",
      },
      {
        q: "Can I sell my receipt?",
        a: "Yes, on the marketplace. You list the whole receipt at a price per unit that you set, and it's reserved for 14 days while the listing runs. When it sells, the buyer gets a receipt of their own and yours closes.",
      },
      {
        q: "How do I collect my commodity?",
        a: "Ask to withdraw in the app. You see the fee before you confirm and pay it into your warehouse's account. Once an administrator approves, the warehouse hands the goods over.",
      },
    ],
  },
  {
    id: "loans",
    title: "Loans and liens",
    questions: [
      {
        q: "Does SecureStore lend money?",
        a: "No. The loan is agreed between you and the bank. SecureStore keeps the receipt, the valuation and the bank's lien on one record while the loan runs.",
      },
      {
        q: "How is my commodity valued for a loan?",
        a: "At the reference price your warehouse's organisation has on file for that commodity on the day you pledge. The valuation is saved with the pledge, so you and the bank see the same figure.",
      },
      {
        q: "What happens when my loan is repaid?",
        a: "The bank releases the lien, in full or in part, and the released stock is yours to use again: pledge it, sell it or collect it.",
      },
      {
        q: "What if a bank won't release a lien?",
        a: "A court can order the release. SecureStore's platform team then releases the lien, with the court order attached to the record.",
      },
    ],
  },
  {
    id: "fees",
    title: "Fees",
    questions: [
      {
        q: "What does storage cost?",
        a: "Your warehouse sets the fees for each commodity: per tonne a month or a day, per bag a week, or a flat rate. Any free days come first. When you pay, the fee covers storage up to the day you plan to collect.",
      },
      {
        q: "What if I collect late?",
        a: "The extra days after your planned collection day are charged, plus your warehouse's late penalty.",
      },
    ],
  },
  {
    id: "security",
    title: "Security and privacy",
    questions: [
      {
        q: "Who can see my information?",
        a: "Only the people who need to: you, your warehouse and, for what you've pledged, your bank.",
      },
      {
        q: "I forgot my password. What now?",
        a: (
          <>
            Use{" "}
            <Link href="/forgot-password" className="font-medium text-brand-700 underline-offset-4 hover:underline">
              Forgot your password?
            </Link>{" "}
            on the sign-in page. We email you a link to set a new one.
          </>
        ),
      },
    ],
  },
];

const Toggle = () => (
  <span
    aria-hidden
    className="relative mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-full ring-1 ring-inset ring-gray-300 transition-colors group-open:bg-brand-900 group-open:ring-brand-900"
  >
    <span className="absolute h-px w-2.5 bg-gray-700 group-open:bg-white" />
    <span className="absolute h-2.5 w-px bg-gray-700 transition-transform group-open:scale-y-0" />
  </span>
);

export const FaqList = ({ questions }: { questions: Question[] }) => (
  <div className="divide-y divide-gray-200 border-y border-gray-200">
    {questions.map((item) => (
      <details key={item.q} className="group">
        <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-5 text-[16.5px] font-medium text-gray-900 [&::-webkit-details-marker]:hidden">
          {item.q}
          <Toggle />
        </summary>
        <div className="-mt-1 max-w-2xl pb-6 pr-10 text-[15.5px] leading-[1.7] text-gray-600">
          {item.a}
        </div>
      </details>
    ))}
  </div>
);
