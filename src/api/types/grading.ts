/**
 * Tenant-admin grading configuration types.
 * Mirrors /store/v1/admin/grading/* endpoints.
 */

export type UnitOfMeasure = "METRIC_TON" | "KILOGRAM" | "BAG" | "LITRE" | "UNIT";

export type GradingLogic = "PERCENTAGE" | "SCORE" | "PASS_FAIL" | "CUSTOM";

export interface GradingCommodity {
  id: string;
  name: string;
  code: string;
  unitOfMeasure: UnitOfMeasure;
  gradingLogic: GradingLogic;
  numberOfGrades: number;
  standardBagWeightKg?: number;
  description?: string;
  parameterCount?: number;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateGradingCommodityPayload {
  name: string;
  code: string;
  unitOfMeasure: UnitOfMeasure;
  gradingLogic: GradingLogic;
  numberOfGrades: number;
  standardBagWeightKg?: number;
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

/**
 * Response is intentionally loose — the backend may evolve which fields it
 * surfaces (grade label, numeric score, reasons, failed parameters, …).
 * Render conditionally so we stay forward-compatible.
 */
export interface ScoreGradingResponse {
  grade?: string;
  gradeLabel?: string;
  score?: number;
  passed?: boolean;
  reasons?: string[];
  failedParameters?: string[];
  recommendation?: string;
  measurements?: Record<string, number>;
  [key: string]: unknown;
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
  CUSTOM: "Custom",
};
