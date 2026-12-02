import { InfoCircle } from "iconsax-reactjs";

import { semantic } from "../ui/tokens";

/** "4 liens aren't valued: their commodity has no reference price." */
export const unpricedLiensCopy = (count: number) =>
  count === 1
    ? "1 lien isn't valued: its commodity has no reference price"
    : `${count.toLocaleString()} liens aren't valued: their commodity has no reference price`;

/**
 * Warning line beside a platform lien value (`collateral.unpricedLiens` on
 * the overview): the value leaves those liens out, so a low total mustn't
 * pass as real. Renders nothing when every active lien is priced.
 */
export const UnpricedLiensNote = ({ count }: { count?: number | null }) =>
  count && count > 0 ? (
    <span className="flex items-start gap-1 font-medium text-warning-700">
      <InfoCircle
        size={12}
        color={semantic.warning[700]}
        className="mt-0.5 shrink-0"
      />
      <span>{unpricedLiensCopy(count)}</span>
    </span>
  ) : null;
