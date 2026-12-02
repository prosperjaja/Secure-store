/**
 * Tenant-admin grading configuration types.
 * Mirrors /store/v1/admin/grading/* endpoints.
 */

export type UnitOfMeasure = "METRIC_TON" | "KILOGRAM" | "BAG" | "LITRE" | "UNIT";

/** BE `GradingLogic` enum. There is no CUSTOM (FE-18). */
export type GradingLogic = "PERCENTAGE" | "SCORE" | "PASS_FAIL";

export interface GradingCommodity {
  id: string;
  name: string;
  code: string;
  unitOfMeasure: UnitOfMeasure;
  /** What storage fees weigh with: per-bag fees on goods not counted in
   *  bags need the bag weight, per-tonne fees on bags need it too, and
   *  per-tonne fees on litres need the density. */
  standardBagWeightKg?: number | null;
  standardDensityKgPerLitre?: number | null;
  gradingLogic: GradingLogic;
  numberOfGrades: number;
  description?: string;
  parameterCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

/** Limits from the BE `CreateCommodityDto`. */
export const COMMODITY_FIELD_MAX = {
  name: 80,
  code: 40,
  description: 500,
} as const;
export const MAX_GRADES = 10;
/** `standardBagWeightKg` must be above 0 (BE minimum 0.001). */
export const MIN_BAG_WEIGHT_KG = 0.001;

/** PATCH /admin/grading/commodities/:id — only what changes. The unit
 *  can't change once there are receipts (COMMODITY_UNIT_LOCKED), nor the
 *  logic or number of grades once there are parameters
 *  (COMMODITY_GRADES_LOCKED). */
export type UpdateGradingCommodityPayload =
  Partial<CreateGradingCommodityPayload>;

export interface CreateGradingCommodityPayload {
  name: string;
  code: string;
  unitOfMeasure: UnitOfMeasure;
  gradingLogic: GradingLogic;
  numberOfGrades: number;
  standardBagWeightKg?: number;
  /** Kilograms per litre, for LITRE commodities: lets per-tonne storage
   *  fees price them. */
  standardDensityKgPerLitre?: number;
  description?: string;
}

export type GradeThresholds = Record<string, number>;

export interface GradingParameter {
  id: string;
  name: string;
  unit: string;
  isDefective: boolean;
  thresholds: GradeThresholds;
  commodityId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateGradingParameterPayload {
  name: string;
  unit: string;
  isDefective: boolean;
  thresholds: GradeThresholds;
}

export type UpdateGradingParameterPayload = Partial<CreateGradingParameterPayload>;

export interface ApplyToWarehousesPayload {
  commodityId: string;
  warehouseIds: string[];
}

export interface ScoreGradingPayload {
  commodityId: string;
  measurements: Record<string, number>;
}

/** One row of the scorer's `perParameter`. */
export interface ScoreGradingParameterResult {
  name: string;
  value: number;
  /** "Grade N", or "REJECTED" when the value is over every grade's limit. */
  grade: string;
  withinThreshold: boolean;
}

/**
 * POST /admin/grading/score: the commodity's name plus the BE `scoreSample`
 * result, the same scorer deposits use. There is no numeric score, pass
 * flag, reasons or recommendation (FE-12).
 */
export interface ScoreGradingResponse {
  commodity: string;
  /** "Grade N", or "REJECTED" when any parameter is over every grade's
   *  limit. */
  computedGrade: string;
  /** Sum of the defective parameters' measurements; 0 when rejected. */
  totalDefectivePct: number;
  /** The "Standard Deduction" parameter's limit at the computed grade, else
   *  0; 0 when rejected. */
  standardDeductionPct: number;
  perParameter: ScoreGradingParameterResult[];
  /** Parameters over every grade's limit, by name. Only when rejected. */
  failingParameters?: string[];
}

export const UNIT_OF_MEASURE_LABELS: Record<UnitOfMeasure, string> = {
  METRIC_TON: "Metric Tonnes (MT)",
  KILOGRAM: "Kilograms (kg)",
  BAG: "Bags",
  LITRE: "Litres",
  UNIT: "Units",
};

export const GRADING_LOGIC_LABELS: Record<GradingLogic, string> = {
  PERCENTAGE: "Percentage-based",
  SCORE: "Score-based",
  PASS_FAIL: "Pass / Fail",
};
