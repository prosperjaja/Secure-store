import clsx from "clsx";

import { ButtonLink, Container } from "./ui";

/**
 * The close of every page: who to talk to, and the way in. `light` follows
 * a pine section; `spaced` follows any section with a ground of its own.
 */
export const CtaBand = ({
  title = "Bring your warehouses, or your lending, onto SecureStore.",
  body = "Warehouse companies and banks join by talking to our team. Farmers and traders get their account from the warehouse that stores their commodity.",
  tone = "pine",
  spaced = false,
}: {
  title?: string;
  body?: string;
  tone?: "pine" | "light";
  spaced?: boolean;
}) => {
  const light = tone === "light";
  return (
    <section
      aria-label="Get started"
      className={clsx(
        "pb-20 sm:pb-24",
        spaced ? "pt-20 sm:pt-24" : "pt-4 sm:pt-6",
      )}
    >
      <Container>
        <div
          className={clsx(
            "flex flex-col gap-8 rounded-2xl px-6 py-12 sm:px-12 sm:py-14 lg:flex-row lg:items-end lg:justify-between lg:gap-16",
            light ? "border border-gray-200 bg-gray-50" : "bg-brand-950",
          )}
        >
          <div className="max-w-2xl">
            <h2
              className={clsx(
                "site-heading text-balance text-[1.875rem] font-semibold leading-[1.12] sm:text-[2.375rem]",
                light ? "text-gray-900" : "text-white",
              )}
            >
              {title}
            </h2>
            <p
              className={clsx(
                "mt-4 max-w-xl text-pretty text-[17px] leading-[1.65]",
                light ? "text-gray-600" : "text-brand-100/75",
              )}
            >
              {body}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <ButtonLink href="/contact" variant={light ? "primary" : "light"} size="lg">
              Talk to our team
            </ButtonLink>
            <ButtonLink href="/sign-in" variant={light ? "secondary" : "outline"} size="lg">
              Sign in
            </ButtonLink>
          </div>
        </div>
      </Container>
    </section>
  );
};
