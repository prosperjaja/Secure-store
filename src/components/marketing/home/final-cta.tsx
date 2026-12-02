import { Reveal } from "../reveal";
import { Arrow, ButtonLink, Container } from "../ui";

/** The close of the home page: who to talk to, and the way in. */
export const FinalCta = () => (
  <section aria-label="Get started" className="relative overflow-hidden py-28 sm:py-36">
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 opacity-70 [background-image:linear-gradient(to_right,var(--color-gray-200)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-gray-200)_1px,transparent_1px)] [background-position:center_center] [background-size:64px_64px] [mask-image:radial-gradient(ellipse_55%_65%_at_50%_50%,#000_15%,transparent_100%)]"
    />
    <div
      aria-hidden
      className="pointer-events-none absolute left-1/2 top-1/2 h-[440px] w-[820px] max-w-[120%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(127,197,175,0.28),transparent)]"
    />
    <Container className="relative text-center">
      <Reveal>
        <p className="text-[14px] font-medium text-brand-700">Get started</p>
        <h2 className="site-display mx-auto mt-4 max-w-3xl text-balance text-[clamp(2.1rem,5vw,3.75rem)] font-semibold leading-[1.04] text-gray-900">
          Bring your warehouses, or your lending, onto SecureStore.
        </h2>
        <p className="mx-auto mt-6 max-w-xl text-pretty text-[17px] leading-[1.65] text-gray-600">
          Warehouse companies and banks join by talking to our team. Farmers
          and traders get their account from the warehouse that stores their
          commodity.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <ButtonLink href="/contact" size="lg" className="group">
            Talk to our team
            <Arrow />
          </ButtonLink>
          <ButtonLink href="/sign-in" variant="secondary" size="lg">
            Sign in
          </ButtonLink>
        </div>
      </Reveal>
    </Container>
  </section>
);
