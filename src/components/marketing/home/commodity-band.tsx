import clsx from "clsx";

import { Container } from "../ui";

/* What warehouses on SecureStore hold. Examples, not a fixed list: each
   warehouse company sets up its own commodities. */
const COMMODITIES = [
  "Maize",
  "Sorghum",
  "Paddy rice",
  "Soybeans",
  "Sesame",
  "Cashew",
  "Cocoa",
  "Groundnut",
  "Cowpea",
  "Millet",
  "Ginger",
  "Fertiliser",
];

/** A slow ribbon of commodity names; it stands still for reduced motion. */
export const CommodityBand = () => (
  <section aria-label="Commodities" className="border-b border-gray-200/70 py-12">
    <Container>
      <p className="text-center text-[14px] text-gray-500">
        Receipts for whatever your warehouses hold, by the tonne, the bag or
        the unit
      </p>
    </Container>
    <div className="relative mt-7 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)] motion-reduce:[mask-image:none]">
      <div className="site-marquee flex w-max motion-reduce:w-full motion-reduce:justify-center">
        {[0, 1].map((copy) => (
          <ul
            key={copy}
            aria-hidden={copy === 1 || undefined}
            className={clsx(
              "flex shrink-0 items-center motion-reduce:w-full motion-reduce:shrink motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:gap-y-3 motion-reduce:px-6",
              copy === 1 && "motion-reduce:hidden",
            )}
          >
            {COMMODITIES.map((name) => (
              <li
                key={name}
                className="flex items-center gap-7 whitespace-nowrap px-3.5 text-[20px] font-medium tracking-[-0.02em] text-gray-500 sm:text-[22px]"
              >
                <span aria-hidden className="size-1.5 rounded-full bg-brand-300" />
                {name}
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  </section>
);
