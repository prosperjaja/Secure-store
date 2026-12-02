import { GradingCommodity } from "../api/types/grading";
import { StorageFeeType } from "../api/types/storage-fees";

/**
 * Why a fee type can't price a commodity, or null when it can. Mirrors the
 * backend's check (storage-fees.service `assertPriceable`), which refuses
 * such a policy with FEE_POLICY_UNIT_MISMATCH: per-tonne and per-bag fees
 * work on weight, so bags need a bag weight, litres a density, and units
 * can't be weighed at all.
 */
export const feePricingProblem = (
  feeType: StorageFeeType | "",
  commodity?: Pick<
    GradingCommodity,
    "unitOfMeasure" | "standardBagWeightKg" | "standardDensityKgPerLitre"
  > | null
): string | null => {
  if (!feeType || feeType === "FLAT_RATE" || !commodity) return null;
  const perBag = feeType === "PER_BAG_PER_WEEK";
  const bagWeight = Number(commodity.standardBagWeightKg ?? 0) > 0;
  const density = Number(commodity.standardDensityKgPerLitre ?? 0) > 0;

  switch (commodity.unitOfMeasure) {
    case "METRIC_TON":
    case "KILOGRAM":
      return perBag && !bagWeight
        ? "A per-bag fee needs this commodity's standard bag weight. Set it with Edit commodity under Grading, or use a per-tonne or flat rate."
        : null;
    case "BAG":
      // A per-bag fee counts the bags; a per-tonne one needs their weight.
      return !perBag && !bagWeight
        ? "A per-tonne fee needs this commodity's standard bag weight. Set it with Edit commodity under Grading, or use a per-bag or flat rate."
        : null;
    case "LITRE":
      if (perBag && !bagWeight) {
        return "A per-bag fee needs this commodity's standard bag weight. Set it with Edit commodity under Grading, or use a flat rate.";
      }
      return density
        ? null
        : "A weight-based fee needs this commodity's standard density. Set it with Edit commodity under Grading, or use a flat rate.";
    default:
      return "This commodity is counted in units, so it can't be priced by weight. Use a flat rate.";
  }
};
