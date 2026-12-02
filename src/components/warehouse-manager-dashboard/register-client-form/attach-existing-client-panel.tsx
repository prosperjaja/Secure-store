"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building,
  Danger,
  InfoCircle,
  SearchNormal1,
  TickCircle,
} from "iconsax-reactjs";

import { TextInput } from "../../ui/mantine/TextInput";
import { Select } from "../../ui/mantine/select";
import { Button } from "../../ui/mantine/button";
import { PersonAvatar } from "../../shared/person-avatar";
import { useDrawerContext } from "../../providers/drawer-provider";
import { useClientLookup } from "../../../hooks/wm/use-client-lookup";
import { useAttachClientToWarehouse } from "../../../hooks/wm/use-attach-client-to-warehouse";
import { useWmWarehouses } from "../../../hooks/wm/use-wm-warehouses";
import {
  WM_CLIENT_ERR,
  WmClientLookupResponse,
  extractWmClientConflict,
} from "../../../api/types/wm";
import { notifyInfo } from "../../../lib/notifications";
import { brand, gray, semantic } from "../../ui/tokens";
import { FORM_CARD, Segmented } from "./ui";

type IdentifierKind = "NIN" | "BVN";

interface Props {
  /**
   * When the parent form flipped into this tab because of a NIN_ALREADY_IN_USE
   * or BVN_ALREADY_IN_USE 409, the identifier the WM just typed lands here
   * pre-filled so they don't retype it.
   */
  prefillIdentifier?: string;
  prefillKind?: IdentifierKind;
}

const clampToDigits = (raw: string, maxLength = 11): string =>
  raw.replace(/\D+/g, "").slice(0, maxLength);

/**
 * "Add an existing client to this warehouse" flow. The user:
 *   1. Picks NIN or BVN, types the 11-digit identifier, clicks Search.
 *   2. Sees a preview card branching on the lookup result:
 *        - found in scope       → offer "View client"
 *        - found elsewhere      → offer warehouse dropdown + Attach CTA
 *        - not found            → offer "Register as new" fall-through
 *   3. Confirms → POST attach → drawer closes on the client's detail page.
 *
 * All security-sensitive concerns (rate limit, timing floor, audit) are
 * enforced by the BE — the FE just renders the branches.
 */
export const AttachExistingClientPanel = ({
  prefillIdentifier,
  prefillKind,
}: Props) => {
  const router = useRouter();
  const { close } = useDrawerContext();

  const [kind, setKind] = useState<IdentifierKind>(prefillKind ?? "NIN");
  const [identifier, setIdentifier] = useState<string>(
    prefillIdentifier ? clampToDigits(prefillIdentifier) : "",
  );
  const [lookup, setLookup] = useState<WmClientLookupResponse | null>(null);
  const [selectedWarehouseId, setSelectedWarehouseId] = useState<string | null>(
    null,
  );
  const [reason, setReason] = useState("");

  const lookupMutation = useClientLookup();
  const attachMutation = useAttachClientToWarehouse();
  const { data: warehouses } = useWmWarehouses();

  const warehouseOptions = useMemo(
    () =>
      (warehouses ?? []).map((w) => ({
        value: w.id,
        label: w.code ? `${w.name} (${w.code})` : w.name,
      })),
    [warehouses],
  );

  // Auto-pick the only warehouse the WM oversees — most WMs have one, and
  // showing a single-option select is friction. Only auto-selects when
  // the WM hasn't already picked something.
  useEffect(() => {
    if (selectedWarehouseId) return;
    if (warehouseOptions.length === 1) {
      setSelectedWarehouseId(warehouseOptions[0].value);
    }
  }, [warehouseOptions, selectedWarehouseId]);

  const canSearch = identifier.length >= 6 && !lookupMutation.isPending;

  const handleSearch = () => {
    if (!canSearch) return;
    setLookup(null);
    lookupMutation.mutate(
      {
        identifier,
        warehouseId: selectedWarehouseId ?? undefined,
      },
      {
        onSuccess: (result) => setLookup(result),
      },
    );
  };

  const handleAttach = () => {
    if (!lookup?.identity || !selectedWarehouseId) return;
    attachMutation.mutate(
      {
        warehouseId: selectedWarehouseId,
        payload: {
          clientId: lookup.identity.id,
          reason: reason.trim() || undefined,
        },
      },
      {
        onSuccess: () => {
          if (!lookup.identity) return;
          router.push(`/clients/${lookup.identity.id}`);
          close();
        },
        onError: (err) => {
          // "Already attached" is a benign race — treat as success.
          const conflict = extractWmClientConflict(err);
          if (conflict?.code === WM_CLIENT_ERR.CLIENT_ALREADY_ATTACHED) {
            notifyInfo("Client is already attached to this warehouse");
            if (lookup.identity) {
              router.push(`/clients/${lookup.identity.id}`);
            }
            close();
          }
        },
      },
    );
  };

  const handleViewInScope = () => {
    if (!lookup?.identity) return;
    router.push(`/clients/${lookup.identity.id}`);
    close();
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Identifier form */}
      <div className={`${FORM_CARD} flex flex-col gap-4`}>
        <div className="flex items-start gap-3">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-brand-50">
            <SearchNormal1 size={16} color={brand[700]} />
          </span>
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold text-gray-900">
              Look up an existing client
            </span>
            <span className="text-sm text-gray-500">
              Enter the client&apos;s NIN or BVN. If they&apos;re already
              registered in your organisation, you can attach them to your
              warehouse instead of creating a duplicate.
            </span>
          </div>
        </div>

        <Segmented
          label="Identifier type"
          value={kind}
          options={[
            { key: "NIN" as IdentifierKind, label: "NIN" },
            { key: "BVN" as IdentifierKind, label: "BVN" },
          ]}
          onChange={setKind}
        />

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <TextInput
            className="flex-1"
            label={
              kind === "NIN"
                ? "National identification number"
                : "Bank verification number"
            }
            withAsterisk
            placeholder={`Enter 11-digit ${kind}`}
            value={identifier}
            inputMode="numeric"
            maxLength={11}
            onChange={(e) => {
              setIdentifier(clampToDigits(e.target.value));
              setLookup(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && canSearch) handleSearch();
            }}
            rightSection={
              <span
                className={`text-xs font-mono font-semibold pr-1 tabular-nums ${
                  identifier.length === 11
                    ? "text-success-700"
                    : identifier.length > 0
                      ? "text-warning-700"
                      : "text-gray-400"
                }`}
              >
                {identifier.length}/11
              </span>
            }
            rightSectionWidth={48}
            classNames={{ input: "font-mono tabular-nums" }}
          />
          <div>
            <Button
              variant="primary"
              onClick={handleSearch}
              disabled={!canSearch}
              loading={lookupMutation.isPending}
              leftSection={
                !lookupMutation.isPending ? (
                  <SearchNormal1 size={14} color="#fff" />
                ) : undefined
              }
            >
              Search
            </Button>
          </div>
        </div>
      </div>

      {/* Result state */}
      {lookup && <LookupResult
        lookup={lookup}
        warehouseOptions={warehouseOptions}
        selectedWarehouseId={selectedWarehouseId}
        onSelectWarehouse={setSelectedWarehouseId}
        reason={reason}
        onReasonChange={setReason}
        onAttach={handleAttach}
        onView={handleViewInScope}
        attaching={attachMutation.isPending}
      />}
    </div>
  );
};

/* ─────────────────────── Result sub-components ─────────────────────── */

interface LookupResultProps {
  lookup: WmClientLookupResponse;
  warehouseOptions: { value: string; label: string }[];
  selectedWarehouseId: string | null;
  onSelectWarehouse: (id: string | null) => void;
  reason: string;
  onReasonChange: (next: string) => void;
  onAttach: () => void;
  onView: () => void;
  attaching: boolean;
}

const LookupResult = ({
  lookup,
  warehouseOptions,
  selectedWarehouseId,
  onSelectWarehouse,
  reason,
  onReasonChange,
  onAttach,
  onView,
  attaching,
}: LookupResultProps) => {
  // Uniform-shape from the BE: identity is null when not found.
  if (!lookup.identity) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-gray-300 bg-gray-50 p-6 text-center">
        <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white text-gray-400">
          <InfoCircle size={18} color="currentColor" />
        </span>
        <span className="text-sm font-semibold text-gray-900">
          No matching client
        </span>
        <span className="max-w-md text-sm text-gray-500">
          No client with that identifier exists in your organisation. Switch
          to the &quot;New client&quot; tab above to register them.
        </span>
      </div>
    );
  }

  // Already visible to this WM — no attach needed.
  if (lookup.existsInScope) {
    return (
      <div className="rounded-xl border border-success-200 bg-success-50 p-5 flex items-start gap-4">
        <PersonAvatar name={lookup.identity.name} size={44} />
        <div className="flex-1 min-w-0 flex flex-col gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-gray-900">
              {lookup.identity.name}
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium font-mono bg-white text-success-700">
              {lookup.identity.clientCode}
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-semibold bg-gray-100 text-gray-600">
              {lookup.identity.type}
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-success-700">
            <TickCircle size={12} color={semantic.success[700]} variant="Bold" />
            Already registered in your view.
          </span>
          <div>
            <Button variant="default" size="sm" onClick={onView}>
              View client
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Found elsewhere — the actual attach flow.
  const canAttach = lookup.canAttach && Boolean(selectedWarehouseId);
  return (
    <div className={`${FORM_CARD} flex flex-col gap-4`}>
      <div className="flex items-start gap-4">
        <PersonAvatar name={lookup.identity.name} size={48} />
        <div className="flex-1 min-w-0 flex flex-col gap-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-semibold text-gray-900">
              {lookup.identity.name}
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-medium font-mono bg-brand-50 text-brand-700">
              {lookup.identity.clientCode}
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-xs font-semibold bg-gray-100 text-gray-600">
              {lookup.identity.type}
            </span>
          </div>
          {lookup.presentInOtherWarehouses > 0 && (
            <span className="text-xs text-gray-500">
              Also present in{" "}
              <span className="font-semibold text-gray-900">
                {lookup.presentInOtherWarehouses}
              </span>{" "}
              other warehouse
              {lookup.presentInOtherWarehouses === 1 ? "" : "s"}.
            </span>
          )}
        </div>
      </div>

      <div className="h-px bg-gray-100" />

      <div className="flex flex-col gap-3">
        <Select
          label="Attach to which warehouse?"
          withAsterisk
          placeholder={
            warehouseOptions.length === 0
              ? "No warehouses assigned to you"
              : "Pick a warehouse"
          }
          value={selectedWarehouseId}
          onChange={onSelectWarehouse}
          data={warehouseOptions}
          disabled={warehouseOptions.length === 0}
          leftSection={<Building size={14} color={gray[400]} />}
        />

        <TextInput
          label={
            <>
              Reason{" "}
              <span className="font-medium text-gray-400">(optional)</span>
            </>
          }
          placeholder='e.g. "Moved from Lagos to Ibadan branch"'
          value={reason}
          onChange={(e) => onReasonChange(e.target.value)}
          maxLength={200}
        />

        <Button
          variant="primary"
          onClick={onAttach}
          disabled={!canAttach}
          loading={attaching}
        >
          Attach client to warehouse
        </Button>

        {!lookup.canAttach && (
          <span className="inline-flex items-center gap-1.5 text-xs text-warning-700">
            <Danger size={12} color={semantic.warning[700]} variant="Bold" />
            This client can&apos;t be attached from here. Contact your admin.
          </span>
        )}
      </div>
    </div>
  );
};
