/**
 * Client-side grading resolver — mirrors the spec where:
 *  • Each parameter has a max threshold per grade (e.g. Grade 1 ≤ 0.5%).
 *  • A measurement qualifies for the LOWEST grade where it stays within
 *    the threshold (≤ threshold).
 *  • A commodity's final grade is the WORST (highest-numbered) grade
 *    across all parameters — i.e. it's pulled down by the limiting one.
 *  • If a measurement exceeds even the highest grade's threshold, the
 *    parameter — and therefore the sample — fails outright.
 *
 * The backend `/admin/grading/score` endpoint remains the source of truth
 * for the final grade. This helper exists to make the reasoning visible
 * to the user (why this grade? which parameter is dragging it down?).
 */

import { GradingParameter } from "../api/types/grading";

export interface ParameterResolution {
  parameter: GradingParameter;
  measurement: number;
  /** "Grade 1" / "Grade 2" / … */
  qualifiedGrade: string | null;
  /** 0-based index, or null when failed. Lower is better. */
  qualifiedIndex: number | null;
  /** Per-grade pass/fail flags in the same order as `gradeKeys`. */
  passByGrade: boolean[];
}

export interface SampleResolution {
  gradeKeys: string[];
  perParameter: ParameterResolution[];
  /** Final qualified grade for the whole sample, null when any parameter fails outright. */
  finalGrade: string | null;
  finalGradeIndex: number | null;
  /** Parameters whose qualified grade is worse than (or equal to, but binding for) the final grade. */
  limitingParameters: ParameterResolution[];
  /** True when at least one parameter exceeds the worst grade's threshold. */
  anyFailed: boolean;
}

const gradeKeyFor = (index: number) => `Grade ${index + 1}`;

const passesThreshold = (measurement: number, threshold: number) =>
  // Per the spec, all thresholds are "Maximum limit" — measurement must be ≤.
  // Use a tiny tolerance to be friendly to floating-point inputs.
  measurement <= threshold + 1e-9;

export const resolveParameter = (
  parameter: GradingParameter,
  measurement: number,
  gradeKeys: string[]
): ParameterResolution => {
  const passByGrade = gradeKeys.map((key) => {
    const threshold = parameter.thresholds?.[key];
    if (typeof threshold !== "number") {
      // Missing threshold for this grade — treat as pass (be lenient).
      return true;
    }
    return passesThreshold(measurement, threshold);
  });

  const firstPassIndex = passByGrade.indexOf(true);
  return {
    parameter,
    measurement,
    qualifiedGrade: firstPassIndex >= 0 ? gradeKeys[firstPassIndex] : null,
    qualifiedIndex: firstPassIndex >= 0 ? firstPassIndex : null,
    passByGrade,
  };
};

export const resolveSample = (
  parameters: GradingParameter[],
  measurements: Record<string, number>,
  numberOfGrades: number
): SampleResolution => {
  const gradeKeys = Array.from({ length: numberOfGrades }, (_, i) =>
    gradeKeyFor(i)
  );

  const perParameter = parameters.map((p) =>
    resolveParameter(p, measurements[p.name] ?? Number.NaN, gradeKeys)
  );

  const anyFailed = perParameter.some((r) => r.qualifiedIndex === null);

  const worstIndex = perParameter.reduce<number | null>((acc, r) => {
    if (r.qualifiedIndex === null) return null; // collapse to failed
    if (acc === null) return acc;
    return Math.max(acc, r.qualifiedIndex);
  }, 0);

  const finalGradeIndex = anyFailed ? null : worstIndex;
  const finalGrade =
    finalGradeIndex !== null ? gradeKeys[finalGradeIndex] : null;

  const limitingParameters = anyFailed
    ? perParameter.filter((r) => r.qualifiedIndex === null)
    : perParameter.filter((r) => r.qualifiedIndex === finalGradeIndex);

  return {
    gradeKeys,
    perParameter,
    finalGrade,
    finalGradeIndex,
    limitingParameters,
    anyFailed,
  };
};
