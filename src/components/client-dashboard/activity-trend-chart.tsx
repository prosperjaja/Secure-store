"use client";

import { useMemo, useState } from "react";
import { Skeleton } from "@mantine/core";
import { ChartFilter } from "./chart-filter";
import { useActivityTrend } from "../../hooks/dashboard/use-activity-trend";
import { ActivityTrendRange } from "../../api/types/dashboard";
import { EmptyState } from "../shared/empty-state";

const WIDTH = 560;
const HEIGHT = 240;
const PADDING_X = 36;
const PADDING_Y = 24;
const GRID_LINES = 4;

const formatShortDate = (value: string) => {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

export const ActivityTrendChart = () => {
  const [range, setRange] = useState<ActivityTrendRange>("1Y");
  const { data, isLoading, isError } = useActivityTrend(range);

  const points = data ?? [];

  const totalActivities = useMemo(
    () => points.reduce((acc, p) => acc + (p.activityCount || 0), 0),
    [points]
  );

  const { linePath, areaPath, max, xAt, yAt } = useMemo(() => {
    if (points.length === 0) {
      return {
        linePath: "",
        areaPath: "",
        max: 0,
        xAt: () => 0,
        yAt: () => 0,
      };
    }

    const maxValue = Math.max(...points.map((p) => p.activityCount), 1);
    const chartWidth = WIDTH - PADDING_X * 2;
    const chartHeight = HEIGHT - PADDING_Y * 2;
    const stepX = points.length <= 1 ? 0 : chartWidth / (points.length - 1);

    const xAt = (i: number) => PADDING_X + i * stepX;
    const yAt = (v: number) =>
      PADDING_Y + chartHeight * (1 - v / maxValue);

    const line = points
      .map((p, i) => {
        const cmd = i === 0 ? "M" : "L";
        return `${cmd}${xAt(i).toFixed(2)},${yAt(p.activityCount).toFixed(2)}`;
      })
      .join(" ");

    const baseline = (HEIGHT - PADDING_Y).toFixed(2);
    const area = `${line} L${xAt(points.length - 1).toFixed(2)},${baseline} L${xAt(0).toFixed(2)},${baseline} Z`;

    return { linePath: line, areaPath: area, max: maxValue, xAt, yAt };
  }, [points]);

  const isEmpty = !isLoading && !isError && points.length === 0;

  return (
    <figure className="flex-1 flex flex-col rounded-lg border bg-white border-gray-200 h-full p-3 gap-3">
      <div className="flex items-center justify-between gap-4">
        <span className="flex flex-col gap-1">
          <h3 className="text-lg font-medium text-[#0E1C43]">Activity Trend</h3>
          {isLoading ? (
            <Skeleton height={16} width={140} />
          ) : (
            <p className="text-sm text-[#667085]">
              <span className="text-xl font-bold text-[#0E1C43] leading-none mr-1.5">
                {totalActivities.toLocaleString()}
              </span>
              total activities ({range})
            </p>
          )}
        </span>
        <ChartFilter value={range} onChange={setRange} />
      </div>

      <div className="flex-1 w-full min-h-[200px]">
        {isLoading ? (
          <Skeleton height="100%" radius="md" />
        ) : isError ? (
          <EmptyState
            tone="error"
            compact
            title="Couldn't load activity trend"
            description="We hit a snag pulling your activity for this range."
          />
        ) : isEmpty ? (
          <EmptyState
            compact
            title="No activity yet for this range"
            description="Deposits, withdrawals and trades will show up here over time."
          />
        ) : (
          <svg
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            preserveAspectRatio="none"
            className="w-full h-full"
          >
            <defs>
              <linearGradient id="activityFill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#4A3AFF" stopOpacity="0.25" />
                <stop offset="100%" stopColor="#4A3AFF" stopOpacity="0" />
              </linearGradient>
            </defs>

            {/* Horizontal grid + y-axis labels */}
            {Array.from({ length: GRID_LINES + 1 }).map((_, i) => {
              const y = PADDING_Y + ((HEIGHT - PADDING_Y * 2) / GRID_LINES) * i;
              const label = Math.round(max * (1 - i / GRID_LINES));
              return (
                <g key={i}>
                  <line
                    x1={PADDING_X}
                    x2={WIDTH - PADDING_X}
                    y1={y}
                    y2={y}
                    stroke="#E9EAF0"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={PADDING_X - 6}
                    y={y + 3}
                    fontSize="9"
                    fill="#98A2B3"
                    textAnchor="end"
                  >
                    {label}
                  </text>
                </g>
              );
            })}

            {/* Area under line */}
            {areaPath && <path d={areaPath} fill="url(#activityFill)" />}

            {/* Line */}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke="#4A3AFF"
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}

            {/* Data points */}
            {points.map((p, i) => (
              <circle
                key={`${p.date}-${i}`}
                cx={xAt(i)}
                cy={yAt(p.activityCount)}
                r={3}
                fill="#fff"
                stroke="#4A3AFF"
                strokeWidth={2}
              >
                <title>
                  {formatShortDate(p.date)} — {p.activityCount} activity
                </title>
              </circle>
            ))}

            {/* X-axis labels (first, middle, last to avoid crowding) */}
            {points.length > 0 &&
              [0, Math.floor(points.length / 2), points.length - 1]
                .filter((i, idx, arr) => arr.indexOf(i) === idx)
                .map((i) => (
                  <text
                    key={`xl-${i}`}
                    x={xAt(i)}
                    y={HEIGHT - 4}
                    fontSize="9"
                    fill="#98A2B3"
                    textAnchor="middle"
                  >
                    {formatShortDate(points[i].date)}
                  </text>
                ))}
          </svg>
        )}
      </div>
    </figure>
  );
};
