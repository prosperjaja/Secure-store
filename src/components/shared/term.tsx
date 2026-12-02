"use client";

import { Tooltip } from "@mantine/core";
import { ReactNode } from "react";

/** Plain definitions for the collateral words people meet first. */
export const GLOSSARY = {
  receipt:
    "Proof of what you've stored: the commodity, how much and its grade. It's what you withdraw, trade or pledge.",
  pledge:
    "Offering some of a receipt's goods to a financier as security for a loan. The financier accepts or declines.",
  lien:
    "A financier's hold on pledged goods. They can't be withdrawn, traded or pledged again until the financier releases them.",
  release:
    "Asking the financier to lift a lien, usually once the loan is repaid. When they approve, the goods are free again.",
  grade:
    "The quality band a deposit meets, measured against the commodity's grading standard. Grade 1 is the best.",
  free:
    "What's on the receipt and not pledged or under a lien, so it can be withdrawn, traded or pledged.",
} as const;

export type GlossaryTerm = keyof typeof GLOSSARY;

/**
 * A word with its meaning a hover or a keyboard focus away, marked with a
 * dotted underline. For terms of art a newcomer may not know.
 */
export const Term = ({
  name,
  children,
}: {
  name: GlossaryTerm;
  children: ReactNode;
}) => (
  <Tooltip
    label={GLOSSARY[name]}
    multiline
    w={280}
    withArrow
    openDelay={150}
    events={{ hover: true, focus: true, touch: true }}
  >
    <span
      tabIndex={0}
      className="cursor-help underline decoration-gray-400 decoration-dotted underline-offset-4 focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
    >
      {children}
    </span>
  </Tooltip>
);
