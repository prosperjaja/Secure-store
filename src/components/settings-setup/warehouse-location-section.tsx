"use client";

import { useState } from "react";
import { Skeleton } from "@mantine/core";
import {
  Box1,
  Buildings2,
  Location,
  MoneyRecive,
  Warning2,
} from "iconsax-reactjs";

import { useAuth } from "../../contexts/auth-context";
import { UserRole } from "../../types/auth";
import { useWmWarehouses } from "../../hooks/wm/use-wm-warehouses";
import { useMeInventoryWarehouses } from "../../hooks/me/use-me-inventory-warehouses";
import { EmptyState } from "../shared/empty-state";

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
 * Both surfaces share the same outer card frame to keep the settings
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
      subtitle="The location you're responsible for"
      tone="wm"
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
      subtitle="Locations holding commodities you've deposited"
      tone="client"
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
        <div className="flex flex-col gap-2">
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
  <div className="group relative overflow-hidden flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-white p-3.5 hover:border-[#C7C0FF] hover:bg-[#FBFAFF] transition-colors">
    <span
      aria-hidden
      className="pointer-events-none absolute -top-12 -right-12 w-28 h-28 rounded-full bg-gradient-to-br from-[#7a4cff]/10 to-transparent blur-2xl"
    />
    <div className="relative flex items-center gap-3 min-w-0">
      <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#3850d9] to-[#7a4cff] shadow-[0_6px_18px_-6px_rgba(56,80,217,0.55)] ring-1 ring-inset ring-white/30 shrink-0">
        <Buildings2 size={18} color="#fff" variant="Bold" />
      </span>
      <div className="flex flex-col gap-0.5 min-w-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-semibold tracking-tight text-[#101828] truncate">
            {name}
          </span>
          {code && (
            <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-mono tracking-wider bg-[#F4F3FF] text-[#5925DC] ring-1 ring-inset ring-[#E0DDFF] shrink-0">
              {code}
            </span>
          )}
        </div>
        {location && (
          <span className="inline-flex items-center gap-1 text-[11px] text-[#667085] truncate">
            <Location size={11} color="#667085" variant="Bold" />
            {location}
          </span>
        )}
      </div>
    </div>
    <div className="relative flex items-center gap-2 shrink-0">
      {typeof eligibleReceipts === "number" && eligibleReceipts > 0 && (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-semibold bg-[#ECFDF3] text-[#067647] ring-1 ring-inset ring-[#ABEFC6]">
          <Box1 size={11} color="#067647" variant="Bold" />
          {eligibleReceipts} eligible
        </span>
      )}
    </div>
  </div>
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
    <div className="rounded-2xl border border-gray-100 bg-white overflow-hidden shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
      {/* Header strip */}
      <div className="flex items-start justify-between gap-3 p-4 border-b border-gray-100 bg-gradient-to-r from-white via-[#FBFAFF] to-[#F4F3FF]/40">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-br from-[#3850d9] to-[#7a4cff] shadow-[0_6px_18px_-6px_rgba(56,80,217,0.55)] ring-1 ring-inset ring-white/30 shrink-0">
            <Buildings2 size={18} color="#fff" variant="Bold" />
          </span>
          <div className="flex flex-col gap-0.5 min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              <h3 className="text-sm font-bold tracking-tight text-[#101828] truncate">
                {name}
              </h3>
              {code && (
                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-mono tracking-wider bg-[#F4F3FF] text-[#5925DC] ring-1 ring-inset ring-[#E0DDFF] shrink-0">
                  {code}
                </span>
              )}
            </div>
            {(address || location) && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[#667085] truncate">
                <Location size={11} color="#667085" variant="Bold" />
                {address ?? location}
              </span>
            )}
          </div>
        </div>
        {utilisationPct !== null && (
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ring-1 ring-inset ${
              utilisationPct >= 85
                ? "bg-[#FEF3F2] text-[#B42318] ring-[#FECDCA]"
                : utilisationPct >= 60
                ? "bg-[#FFFAEB] text-[#B54708] ring-[#FEDF89]"
                : "bg-[#ECFDF3] text-[#067647] ring-[#ABEFC6]"
            }`}
          >
            <MoneyRecive size={12} color="currentColor" variant="Bold" />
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
        <div className="flex flex-col items-center justify-center gap-2 p-10 bg-[#F9FAFB]">
          <Location size={20} color="#98A2B3" variant="Bold" />
          <p className="text-xs text-[#667085]">
            {query
              ? "Map hidden. Click below to load it."
              : "We don't have a location on file for this warehouse yet."}
          </p>
          {query && (
            <button
              type="button"
              onClick={() => setMapEnabled(true)}
              className="text-xs font-semibold text-[#3850d9] hover:underline cursor-pointer"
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

const Card = ({
  title,
  subtitle,
  tone,
  children,
}: {
  title: string;
  subtitle: string;
  tone: "wm" | "client";
  children: React.ReactNode;
}) => (
  <div className="relative bg-white rounded-2xl border border-gray-100 p-5 flex flex-col gap-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
    <span
      aria-hidden
      className={`pointer-events-none absolute inset-x-0 top-0 h-1 ${
        tone === "wm"
          ? "bg-gradient-to-r from-[#3850d9] via-[#7a4cff] to-[#3850d9]"
          : "bg-gradient-to-r from-[#12B76A] via-[#3CCB7F] to-[#12B76A]"
      } opacity-60`}
    />
    <div className="flex flex-col gap-1">
      <h2 className="text-base font-bold tracking-tight text-[#101828]">
        {title}
      </h2>
      <p className="text-sm text-[#667085]">{subtitle}</p>
    </div>
    {children}
  </div>
);

const ErrorBlock = ({ onRetry }: { onRetry: () => void }) => (
  <div className="flex items-start gap-2.5 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] p-3">
    <Warning2 size={16} color="#B42318" variant="Bold" />
    <div className="flex flex-col gap-1">
      <span className="text-xs font-semibold text-[#B42318]">
        Couldn&apos;t load the warehouse list
      </span>
      <button
        type="button"
        onClick={onRetry}
        className="text-xs font-semibold text-[#B42318] hover:underline cursor-pointer self-start"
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
    icon={<Buildings2 size={20} color="#5925DC" variant="Bold" />}
  />
);
