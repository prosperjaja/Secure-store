"use client";

import { ComboboxItem, OptionsFilter, Skeleton, TextInput } from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { Box1, Chart2 } from "iconsax-reactjs";

import { Select } from "../../ui/mantine/select";
import { DepositDraft } from "./index";
import { StatusBadge } from "../../ui/status-badge";
import { WmAcceptedCommodity, WmGradingParameter } from "../../../api/types/wm";
import { WmWarehouse } from "../../../api/types/wm";
import { isWholeUnit, quantityPrecisionError } from "../../../lib/quantity";
import {
  depositDateBounds,
  depositDateError,
} from "../../../lib/deposit-date";
import {
  FORM_CARD,
  FieldErrors,
  SectionHeading,
} from "../../warehouse-manager-dashboard/register-client-form/ui";

interface Props {
  draft: DepositDraft;
  onChange: (updater: (d: DepositDraft) => DepositDraft) => void;
  /** Inline errors from Continue, keyed by field. */
  errors?: FieldErrors;
  showClientPicker?: boolean;
  /** Clients matching the search, plus the picked one. */
  clients?: { value: string; label: string }[];
  loadingClients?: boolean;
  /** The typed search hasn't come back yet, so `clients` may not match it. */
  searchingClients?: boolean;
  clientSearch?: string;
  onClientSearchChange?: (search: string) => void;
  selectedClientId?: string;
  onClientChange?: (id: string) => void;
  warehouses: WmWarehouse[];
  loadingWarehouses: boolean;
  commodities: WmAcceptedCommodity[];
  parameters: WmGradingParameter[];
  loadingParams: boolean;
  paramsError: boolean;
  unitOfMeasure?: string;
}

const PANEL = `${FORM_CARD} flex flex-col gap-4`;

/** Error key for a grading measurement: `measurements.<parameter id>`. */
export const measurementKey = (parameterId: string) =>
  `measurements.${parameterId}`;

/** The server's matches as they came: they can match on the client code or
 *  login email, which the option labels don't show. */
const serverMatches: OptionsFilter = ({ options }) => options;

/** Clients whose name has every typed word, in any order. */
const everyWord: OptionsFilter = ({ options, search }) => {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  return (options as ComboboxItem[]).filter((o) =>
    words.every((w) => o.label.toLowerCase().includes(w))
  );
};

export const Step1CommodityDetails = ({
  draft,
  onChange,
  errors,
  showClientPicker,
  clients = [],
  loadingClients,
  searchingClients,
  clientSearch = "",
  onClientSearchChange,
  selectedClientId,
  onClientChange,
  warehouses,
  loadingWarehouses,
  commodities,
  parameters,
  loadingParams,
  paramsError,
  unitOfMeasure,
}: Props) => {
  const dateBounds = depositDateBounds();
  const setField = <K extends keyof DepositDraft>(
    field: K,
    value: DepositDraft[K]
  ) => onChange((d) => ({ ...d, [field]: value }));

  const setMeasurement = (id: string, value: string) =>
    onChange((d) => ({
      ...d,
      measurements: { ...d.measurements, [id]: value },
    }));

  // Nothing typed, nothing pending and still empty: there are no clients.
  const noClients =
    !loadingClients &&
    !searchingClients &&
    !clientSearch.trim() &&
    clients.length === 0;

  return (
    <div className="flex flex-col gap-6">
      {/* Deposit details panel */}
      <div className={PANEL}>
        <SectionHeading
          icon={Box1}
          title="Deposit details"
          subtitle="Where the commodity goes and how much"
        />

        <div className="flex flex-col gap-4">
          {showClientPicker && (
            <Select
              label="Client"
              withAsterisk
              placeholder={
                loadingClients
                  ? "Loading clients…"
                  : noClients
                  ? "No clients found"
                  : "Search by name or client code"
              }
              disabled={loadingClients || noClients}
              value={selectedClientId || null}
              onChange={(v) => onClientChange?.(v ?? "")}
              data={clients}
              searchable
              searchValue={clientSearch}
              onSearchChange={onClientSearchChange}
              // Searched on the server (every word, across code, names and
              // email). Names are narrowed here only while the latest
              // search is still on its way.
              filter={searchingClients ? everyWord : serverMatches}
              nothingFoundMessage={searchingClients ? "Searching…" : "No matches"}
              error={errors?.client}
            />
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Warehouse"
              withAsterisk
              placeholder={
                loadingWarehouses
                  ? "Loading warehouses…"
                  : warehouses.length === 0
                  ? "No warehouses assigned to you"
                  : "Select warehouse"
              }
              disabled={loadingWarehouses || warehouses.length === 0}
              value={draft.warehouseId || null}
              onChange={(v) => setField("warehouseId", v ?? "")}
              data={warehouses.map((w) => ({
                value: w.id,
                label: w.code ? `${w.name} (${w.code})` : w.name,
              }))}
              searchable
              error={errors?.warehouseId}
            />

            <Select
              label="Commodity"
              withAsterisk
              placeholder={
                !draft.warehouseId
                  ? "Select a warehouse first"
                  : commodities.length === 0
                  ? "No accepted commodities on this warehouse"
                  : "Select commodity"
              }
              disabled={!draft.warehouseId || commodities.length === 0}
              value={draft.commodityId || null}
              onChange={(v) => setField("commodityId", v ?? "")}
              data={commodities.map((c) => ({
                value: (c.id ?? c.commodityId) as string,
                label: (c.name ?? c.commodity ?? c.id) as string,
              }))}
              searchable
              error={errors?.commodityId}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextInput
              label={unitOfMeasure ? `Quantity (${unitOfMeasure})` : "Quantity"}
              withAsterisk
              placeholder="Enter quantity"
              type="number"
              min={0}
              // Receipts hold 3 decimal places; bags and units are whole.
              step={isWholeUnit(unitOfMeasure) ? 1 : 0.001}
              inputMode={isWholeUnit(unitOfMeasure) ? "numeric" : "decimal"}
              value={draft.quantity}
              onChange={(e) => setField("quantity", e.target.value)}
              error={
                errors?.quantity ??
                quantityPrecisionError(draft.quantity, unitOfMeasure) ??
                undefined
              }
            />
            <DateInput
              label="Date of deposit"
              placeholder="Select date"
              valueFormat="DD/MM/YYYY"
              clearable
              popoverProps={{ withinPortal: true }}
              value={draft.dateOfDeposit || null}
              onChange={(v) => setField("dateOfDeposit", v ?? "")}
              // Today or up to 30 days back, in Lagos (R-04).
              minDate={dateBounds.min}
              maxDate={dateBounds.max}
              error={depositDateError(draft.dateOfDeposit)}
              classNames={{ input: "!h-10" }}
            />
          </div>
        </div>
      </div>

      {/* Grading measurements panel — only when a commodity is picked */}
      {draft.commodityId && (
        <div className={PANEL}>
          <SectionHeading
            icon={Chart2}
            title="Grading measurements"
            subtitle="The system grades the commodity from these values"
          />

          {loadingParams && (
            <div className="flex flex-col gap-2">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} height={36} radius="md" />
              ))}
            </div>
          )}

          {!loadingParams && paramsError && (
            <p className="text-sm text-danger-700">
              Couldn&apos;t load grading parameters for this commodity.
            </p>
          )}

          {!loadingParams && !paramsError && parameters.length === 0 && (
            <p className="text-sm text-gray-500">
              This commodity has no grading parameters configured. Ask the
              tenant admin to define them before depositing.
            </p>
          )}

          {!loadingParams && parameters.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {parameters.map((p) => (
                <TextInput
                  key={p.id}
                  label={
                    <span className="inline-flex items-center gap-1.5">
                      <span>{p.name}</span>
                      {p.unit && (
                        <span className="text-xs text-gray-400">
                          ({p.unit})
                        </span>
                      )}
                      {p.isDefective && (
                        <StatusBadge tone="danger" label="Defective" />
                      )}
                    </span>
                  }
                  withAsterisk
                  placeholder={`Enter ${p.name.toLowerCase()}`}
                  type="number"
                  step="0.01"
                  value={draft.measurements[p.id] ?? ""}
                  onChange={(e) => setMeasurement(p.id, e.target.value)}
                  error={errors?.[measurementKey(p.id)]}
                />
              ))}
            </div>
          )}
        </div>
      )}

    </div>
  );
};
