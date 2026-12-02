"use client";

import { useState } from "react";
import { Skeleton } from "@mantine/core";
import { Box1, Buildings2, Location, Warning2 } from "iconsax-reactjs";

import { useAuth } from "../../contexts/auth-context";
import { UserRole } from "../../types/auth";
import { useWmWarehouses } from "../../hooks/wm/use-wm-warehouses";
import { useMeInventoryWarehouses } from "../../hooks/me/use-me-inventory-warehouses";
import { EmptyState } from "../shared/empty-state";
import { Card } from "../ui/page";
import { brand, gray, semantic } from "../ui/tokens";

/**
 * Settings → Profile: warehouse context section, slotted under "Details".
 *
 * Two roles, two presentations:
 *   - WM: their assigned warehouse(s) with an embedded map iframe each,
 *         so they can confirm at a glance which location they're
 *         responsible for.
 *   - CLIENT: a list of warehouses they currently have inventory in,
 *         pulled from /me/inventory/warehouses. The same endpoint
 *         drives the withdrawal flow's cascading selector, so opening
 *         settings warms its cache as a side benefit.
 *
 * Both surfaces share the kit `Card` frame to keep the settings
 * page visually consistent; the inner content branches on role.
 *
 * Other roles (TA / Global / Financier) skip the section entirely —
 * they don't have a 1-to-1 warehouse relationship to render here.
 */
export const WarehouseLocationSection = () => {
  const { user } = useAuth();
  const role = user?.role;

  if (role === UserRole.WAREHOUSE_MANAGER) {
    return <WmWarehouseLocations />;
  }
  if (role === UserRole.CLIENT) {
    return <ClientWarehouseList />;
  }
  return null;
};

/* ────────────────────────────────────────────────────────────────────
 * WM view — embedded map per assigned warehouse
 * ──────────────────────────────────────────────────────────────────── */

const WmWarehouseLocations = () => {
  const { data, isLoading, isError, refetch } = useWmWarehouses();
  const warehouses = data ?? [];

  return (
    <Card
      title="My warehouse"
      description="The location you're responsible for"
      bodyClassName="flex flex-col gap-4"
    >
      {isLoading ? (
        <div className="flex flex-col gap-3">
          <Skeleton height={20} radius="sm" width="40%" />
          <Skeleton height={280} radius="md" />
        </div>
      ) : isError ? (
        <ErrorBlock onRetry={() => refetch()} />
      ) : warehouses.length === 0 ? (
        <EmptyBlock
          title="No warehouse assignment yet"
          description="Once an administrator assigns you to a warehouse, its location will appear here."
        />
      ) : (
        <div className="flex flex-col gap-5">
          {warehouses.map((w) => (
            <WarehouseMapPanel
              key={w.id}
              name={w.name}
              code={w.code ?? null}
              location={w.location ?? null}
              address={w.address ?? null}
              capacityMt={w.capacityMt ?? null}
              utilizedMt={w.utilizedMt ?? null}
            />
          ))}
        </div>
      )}
    </Card>
  );
};

/* ────────────────────────────────────────────────────────────────────
 * CLIENT view — list of warehouses they have inventory in
 * ──────────────────────────────────────────────────────────────────── */

const ClientWarehouseList = () => {
  const { data, isLoading, isError, refetch } = useMeInventoryWarehouses();
  const warehouses = data ?? [];

  return (
    <Card
      title="Your warehouses"
      description="Locations holding commodities you've deposited"
      flush={!isLoading && !isError && warehouses.length > 0}
      bodyClassName="flex flex-col gap-4"
    >
      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <Skeleton key={i} height={62} radius="md" />
          ))}
        </div>
      ) : isError ? (
        <ErrorBlock onRetry={() => refetch()} />
      ) : warehouses.length === 0 ? (
        <EmptyBlock
          title="No active deposits yet"
          description="Once you deposit commodities at any of our partner warehouses, they'll show up here."
        />
      ) : (
        <div className="flex flex-col divide-y divide-gray-100">
          {warehouses.map((w) => (
            <ClientWarehouseRow
              key={w.id}
              name={w.name}
              code={w.code ?? null}
              location={w.location ?? null}
              eligibleReceipts={w.eligibleReceiptCount}
            />
          ))}
        </div>
      )}
    </Card>
  );
};

const ClientWarehouseRow = ({
  name,
  code,
  location,
  eligibleReceipts,
}: {
  name: string;
  code: string | null;
  location: string | null;
  eligibleReceipts?: number;
}) => (
  <div className="flex items-center justify-between gap-3 px-5 py-3.5">
    <div className="flex min-w-0 items-center gap-3">
      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50">
        <Buildings2 size={18} color={brand[700]} />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-medium text-gray-900">
            {name}
          </span>
          {code && <CodeChip>{code}</CodeChip>}
        </div>
        {location && (
          <span className="inline-flex min-w-0 items-center gap-1 text-xs text-gray-500">
            <Location size={12} color={gray[400]} className="shrink-0" />
            <span className="truncate">{location}</span>
          </span>
        )}
      </div>
    </div>
    {typeof eligibleReceipts === "number" && eligibleReceipts > 0 && (
      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success-50 px-2 py-0.5 text-xs font-medium text-success-700 tabular-nums">
        <Box1 size={12} color="currentColor" />
        {eligibleReceipts} eligible
      </span>
    )}
  </div>
);

const CodeChip = ({ children }: { children: React.ReactNode }) => (
  <span className="inline-flex shrink-0 items-center rounded-md bg-gray-100 px-1.5 py-0.5 font-mono text-[11px] text-gray-600">
    {children}
  </span>
);

/* ────────────────────────────────────────────────────────────────────
 * Map panel — Google Maps embed (no API key needed for the q=… variant)
 * ──────────────────────────────────────────────────────────────────── */

const WarehouseMapPanel = ({
  name,
  code,
  location,
  address,
  capacityMt,
  utilizedMt,
}: {
  name: string;
  code: string | null;
  location: string | null;
  address: string | null;
  capacityMt: number | null;
  utilizedMt: number | null;
}) => {
  // Prefer the most specific string we have for the search query —
  // address > location > name. Google's embed handles the geocoding.
  const query = address || location || name;
  // Two states: loading the iframe, and showing a "couldn't load"
  // fallback if the user opted to hide the map (e.g. on slow connections).
  const [mapEnabled, setMapEnabled] = useState(true);

  const utilisationPct =
    typeof capacityMt === "number" &&
    typeof utilizedMt === "number" &&
    capacityMt > 0
      ? Math.min(100, Math.round((utilizedMt / capacityMt) * 100))
      : null;

  return (
    <div className="overflow-hidden rounded-lg border border-gray-200 bg-white">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 px-4 py-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50">
            <Buildings2 size={18} color={brand[700]} />
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <div className="flex min-w-0 items-center gap-2">
              <h3 className="truncate text-sm font-medium text-gray-900">
                {name}
              </h3>
              {code && <CodeChip>{code}</CodeChip>}
            </div>
            {(address || location) && (
              <span className="inline-flex min-w-0 items-center gap-1 text-xs text-gray-500">
                <Location size={12} color={gray[400]} className="shrink-0" />
                <span className="truncate">{address ?? location}</span>
              </span>
            )}
          </div>
        </div>
        {utilisationPct !== null && (
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums ${
              utilisationPct >= 85
                ? "bg-danger-50 text-danger-700"
                : utilisationPct >= 60
                ? "bg-warning-50 text-warning-700"
                : "bg-success-50 text-success-700"
            }`}
          >
            {utilisationPct}% used
          </span>
        )}
      </div>

      {/* Map */}
      {mapEnabled && query ? (
        // The `q=` embed needs no API key. We sandbox the iframe so a
        // future change in Google's embed page can't navigate the parent.
        <iframe
          title={`Map of ${name}`}
          src={`https://www.google.com/maps?q=${encodeURIComponent(
            query
          )}&output=embed`}
          width="100%"
          height="280"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          sandbox="allow-scripts allow-same-origin allow-popups"
          className="block w-full border-0"
        />
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 bg-gray-50 p-10">
          <Location size={20} color={gray[400]} />
          <p className="text-sm text-gray-500">
            {query
              ? "Map hidden. Click below to load it."
              : "We don't have a location on file for this warehouse yet."}
          </p>
          {query && (
            <button
              type="button"
              onClick={() => setMapEnabled(true)}
              className="cursor-pointer text-sm font-medium text-brand-700 hover:underline"
            >
              Show map
            </button>
          )}
        </div>
      )}
    </div>
  );
};

/* ────────────────────────────────────────────────────────────────────
 * Shared chrome
 * ──────────────────────────────────────────────────────────────────── */

const ErrorBlock = ({ onRetry }: { onRetry: () => void }) => (
  <div className="m-0 flex items-start gap-2.5 rounded-lg border border-danger-200 bg-danger-50 p-3">
    <Warning2
      size={16}
      color={semantic.danger[700]}
      variant="Bold"
      className="shrink-0"
    />
    <div className="flex flex-col gap-1">
      <span className="text-sm font-medium text-danger-700">
        Couldn&apos;t load the warehouse list
      </span>
      <button
        type="button"
        onClick={onRetry}
        className="cursor-pointer self-start text-sm font-medium text-danger-700 hover:underline"
      >
        Retry
      </button>
    </div>
  </div>
);

const EmptyBlock = ({
  title,
  description,
}: {
  title: string;
  description: string;
}) => (
  <EmptyState
    compact
    title={title}
    description={description}
    icon={<Buildings2 size={20} color={gray[500]} />}
  />
);
