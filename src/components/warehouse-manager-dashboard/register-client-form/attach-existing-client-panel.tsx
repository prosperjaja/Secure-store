"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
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
      <div className="rounded-2xl ring-1 ring-[#E0DDFF]/60 bg-[radial-gradient(120%_120%_at_100%_0%,#F4F3FF_0%,#FFFFFF_55%)] p-5 flex flex-col gap-4">
        <div className="flex items-start gap-3">
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white border border-[#E0DDFF] shadow-[0_1px_2px_rgba(16,24,40,0.04)] flex-shrink-0">
            <SearchNormal1 size={17} color="#5925DC" variant="Bold" />
          </span>
          <div className="flex flex-col gap-0.5">
            <span className="text-sm font-semibold text-[#101828]">
              Look up an existing client
            </span>
            <span className="text-xs text-[#667085] leading-relaxed">
              Enter the client&apos;s NIN or BVN. If they&apos;re already
              registered in your organisation, you can attach them to your
              warehouse instead of creating a duplicate.
            </span>
          </div>
        </div>

        {/* Kind radio — animated segmented pill */}
        <div className="inline-flex items-center gap-1 bg-white border border-gray-200/70 rounded-xl p-1 self-start shadow-[0_1px_2px_rgba(16,24,40,0.04)]">
          {(["NIN", "BVN"] as IdentifierKind[]).map((k) => {
            const active = kind === k;
            return (
              <button
                key={k}
                type="button"
                onClick={() => setKind(k)}
                className={`relative px-5 py-1.5 text-xs font-semibold rounded-lg transition-colors duration-200 cursor-pointer ${
                  active ? "text-white" : "text-[#667085] hover:text-[#344054]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="identifier-kind-active"
                    className="absolute inset-0 rounded-lg bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)]"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  />
                )}
                <span className="relative z-10">{k}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-start gap-3">
          <div className="flex-1 flex flex-col gap-1.5">
            <label className="text-[12px] font-semibold text-[#344054]">
              {kind === "NIN"
                ? "National Identification Number"
                : "Bank Verification Number"}
            </label>
            <TextInput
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
                  className={`text-[11px] font-mono font-semibold pr-1 tabular-nums ${
                    identifier.length === 11
                      ? "text-[#067647]"
                      : identifier.length > 0
                        ? "text-[#B54708]"
                        : "text-[#98A2B3]"
                  }`}
                >
                  {identifier.length}/11
                </span>
              }
              rightSectionWidth={48}
              classNames={{
                input:
                  "!h-11 !rounded-lg !border-[#E4E7EC] !bg-white !text-[#101828] !font-mono !tracking-[0.15em] placeholder:!text-[#98A2B3] placeholder:!font-sans placeholder:!tracking-normal focus:!border-[#7a4cff] focus:!ring-2 focus:!ring-[#7a4cff]/15 transition-shadow",
              }}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold text-transparent select-none">
              .
            </span>
            <Button
              onClick={handleSearch}
              disabled={!canSearch}
              loading={lookupMutation.isPending}
              leftSection={
                !lookupMutation.isPending ? (
                  <SearchNormal1 size={14} color="#fff" />
                ) : undefined
              }
              classNames={{
                root: "!bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] !rounded-lg !h-11 !px-5 !shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)] !border-0 hover:!opacity-95 disabled:!opacity-40",
              }}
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
      <div className="rounded-2xl border border-dashed border-[#D0D5DD] bg-[#FBFAFF] p-6 flex flex-col items-center text-center gap-2">
        <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white ring-1 ring-inset ring-[#E4E7EC] text-[#98A2B3]">
          <InfoCircle size={20} color="currentColor" variant="Bold" />
        </span>
        <span className="text-sm font-semibold text-[#101828]">
          No matching client
        </span>
        <span className="text-xs text-[#667085] max-w-md">
          No client with that identifier exists in your organisation. Switch
          to the &quot;New client&quot; tab above to register them.
        </span>
      </div>
    );
  }

  // Already visible to this WM — no attach needed.
  if (lookup.existsInScope) {
    return (
      <div className="rounded-2xl border border-[#ABEFC6] bg-[#F6FEF9] p-5 flex items-start gap-4">
        <PersonAvatar name={lookup.identity.name} size={44} />
        <div className="flex-1 min-w-0 flex flex-col gap-2">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-bold text-[#101828]">
              {lookup.identity.name}
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold font-mono bg-white text-[#067647] ring-1 ring-inset ring-[#ABEFC6]">
              {lookup.identity.clientCode}
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#F2F4F7] text-[#475467]">
              {lookup.identity.type}
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#067647]">
            <TickCircle size={12} color="#067647" variant="Bold" />
            Already registered in your view.
          </span>
          <div>
            <Button
              onClick={onView}
              classNames={{
                root: "!bg-white !text-[#067647] !ring-1 !ring-inset !ring-[#ABEFC6] hover:!bg-[#F6FEF9] !h-9 !px-4 !rounded-lg !border-0 !shadow-none",
              }}
            >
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
    <div className="rounded-2xl border border-[#E0DDFF] bg-gradient-to-br from-[#FBFAFF] via-white to-[#FBFAFF] p-5 flex flex-col gap-4">
      <div className="flex items-start gap-4">
        <PersonAvatar name={lookup.identity.name} size={48} />
        <div className="flex-1 min-w-0 flex flex-col gap-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm font-bold text-[#101828]">
              {lookup.identity.name}
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold font-mono bg-white text-[#5925DC] ring-1 ring-inset ring-[#E0DDFF]">
              {lookup.identity.clientCode}
            </span>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-[#F2F4F7] text-[#475467]">
              {lookup.identity.type}
            </span>
          </div>
          {lookup.presentInOtherWarehouses > 0 && (
            <span className="text-[11px] text-[#667085]">
              Also present in{" "}
              <span className="font-semibold text-[#101828]">
                {lookup.presentInOtherWarehouses}
              </span>{" "}
              other warehouse
              {lookup.presentInOtherWarehouses === 1 ? "" : "s"}.
            </span>
          )}
        </div>
      </div>

      <div className="h-px bg-[#E0DDFF]" />

      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <label className="text-[12px] font-semibold text-[#344054]">
            Attach to which warehouse?
          </label>
          <Select
            placeholder={
              warehouseOptions.length === 0
                ? "No warehouses assigned to you"
                : "Pick a warehouse"
            }
            value={selectedWarehouseId}
            onChange={onSelectWarehouse}
            data={warehouseOptions}
            disabled={warehouseOptions.length === 0}
            leftSection={<Building size={14} color="#98A2B3" />}
            styles={{ dropdown: { color: "#000" } }}
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-[12px] font-semibold text-[#344054]">
            Reason <span className="font-medium text-[#98A2B3]">(optional)</span>
          </label>
          <TextInput
            placeholder='e.g. "Moved from Lagos to Ibadan branch"'
            value={reason}
            onChange={(e) => onReasonChange(e.target.value)}
            maxLength={200}
          />
        </div>

        <Button
          onClick={onAttach}
          disabled={!canAttach}
          loading={attaching}
          classNames={{
            root: "!bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] !rounded-lg !h-11 !shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)] !border-0 hover:!opacity-95 disabled:!opacity-40",
          }}
        >
          Attach client to warehouse
        </Button>

        {!lookup.canAttach && (
          <span className="inline-flex items-center gap-1.5 text-[11px] text-[#B54708]">
            <Danger size={12} color="#B54708" variant="Bold" />
            This client can&apos;t be attached from here. Contact your admin.
          </span>
        )}
      </div>
    </div>
  );
};
