"use client";

import { TextInput } from "@mantine/core";
import { DateInput } from "@mantine/dates";
import { Box1, Chart2 } from "iconsax-reactjs";

import { Button } from "../../ui/mantine/button";
import { Select } from "../../ui/mantine/select";
import { DepositDraft } from "./index";
import { WmAcceptedCommodity, WmGradingParameter } from "../../../api/types/wm";
import { WmWarehouse } from "../../../api/types/wm";

interface Props {
  draft: DepositDraft;
  onChange: (updater: (d: DepositDraft) => DepositDraft) => void;
  showClientPicker?: boolean;
  clients?: { value: string; label: string }[];
  loadingClients?: boolean;
  selectedClientId?: string;
  onClientChange?: (id: string) => void;
  warehouses: WmWarehouse[];
  loadingWarehouses: boolean;
  commodities: WmAcceptedCommodity[];
  parameters: WmGradingParameter[];
  loadingParams: boolean;
  paramsError: boolean;
  unitOfMeasure?: string;
  onContinue: () => void;
  onCancel: () => void;
}

const inputCls = { input: "!h-[42px] !rounded-lg" };

const PANEL =
  "bg-white border border-gray-100 ring-1 ring-inset ring-black/[0.03] p-5 rounded-2xl shadow-[0_1px_2px_rgba(16,24,40,0.04)]";

const SectionHeading = ({
  icon: Icon,
  title,
  subtitle,
  grad,
}: {
  icon: typeof Box1;
  title: string;
  subtitle: string;
  grad: string;
}) => (
  <div className="flex items-center gap-3 mb-4">
    <span
      className={`inline-flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br ${grad} shadow-[0_8px_18px_-8px_rgba(56,80,217,0.6)] ring-1 ring-inset ring-white/30 shrink-0`}
    >
      <Icon size={18} color="#fff" variant="Bold" />
    </span>
    <div className="flex flex-col">
      <h3 className="text-base font-semibold text-[#101828]">{title}</h3>
      <p className="text-xs text-[#667085]">{subtitle}</p>
    </div>
  </div>
);

const FieldLabel = ({ children }: { children: React.ReactNode }) => (
  <label className="text-sm font-medium text-[#344054]">{children}</label>
);

export const Step1CommodityDetails = ({
  draft,
  onChange,
  showClientPicker,
  clients = [],
  loadingClients,
  selectedClientId,
  onClientChange,
  warehouses,
  loadingWarehouses,
  commodities,
  parameters,
  loadingParams,
  paramsError,
  unitOfMeasure,
  onContinue,
  onCancel,
}: Props) => {
  const setField = <K extends keyof DepositDraft>(
    field: K,
    value: DepositDraft[K]
  ) => onChange((d) => ({ ...d, [field]: value }));

  const setMeasurement = (id: string, value: string) =>
    onChange((d) => ({
      ...d,
      measurements: { ...d.measurements, [id]: value },
    }));

  return (
    <div className="flex flex-col gap-6">
      {/* Deposit details panel */}
      <div className={PANEL}>
        <SectionHeading
          icon={Box1}
          title="Deposit details"
          subtitle="Where the commodity goes and how much"
          grad="from-[#3850d9] to-[#7a4cff]"
        />

        <div className="flex flex-col gap-4">
          {showClientPicker && (
            <div className="flex flex-col gap-1.5">
              <FieldLabel>Client</FieldLabel>
              <Select
                placeholder={
                  loadingClients
                    ? "Loading clients…"
                    : clients.length === 0
                    ? "No clients found"
                    : "Select client"
                }
                disabled={loadingClients || clients.length === 0}
                value={selectedClientId || null}
                onChange={(v) => onClientChange?.(v ?? "")}
                data={clients}
                searchable
                classNames={inputCls}
                styles={{ dropdown: { color: "#000" } }}
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <FieldLabel>Warehouse</FieldLabel>
              <Select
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
                classNames={inputCls}
                styles={{ dropdown: { color: "#000" } }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <FieldLabel>Commodity</FieldLabel>
              <Select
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
                classNames={inputCls}
                styles={{ dropdown: { color: "#000" } }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <FieldLabel>
                Quantity {unitOfMeasure ? `(${unitOfMeasure})` : ""}
              </FieldLabel>
              <TextInput
                placeholder="Enter quantity"
                type="number"
                step="0.01"
                value={draft.quantity}
                onChange={(e) => setField("quantity", e.target.value)}
                classNames={inputCls}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <FieldLabel>Date of deposit</FieldLabel>
              <DateInput
                placeholder="Select date"
                valueFormat="DD/MM/YYYY"
                clearable
                popoverProps={{ withinPortal: true }}
                value={draft.dateOfDeposit || null}
                onChange={(v) => setField("dateOfDeposit", v ?? "")}
                maxDate={new Date()}
                classNames={inputCls}
              />
            </div>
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
            grad="from-[#12B76A] to-[#3CCB7F]"
          />

          {loadingParams && (
            <div className="flex flex-col gap-2">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-10 rounded-lg bg-gray-100 animate-pulse"
                />
              ))}
            </div>
          )}

          {!loadingParams && paramsError && (
            <p className="text-sm text-red-600">
              Couldn&apos;t load grading parameters for this commodity.
            </p>
          )}

          {!loadingParams && !paramsError && parameters.length === 0 && (
            <p className="text-sm text-[#667085]">
              This commodity has no grading parameters configured. Ask the
              tenant admin to define them before depositing.
            </p>
          )}

          {!loadingParams && parameters.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {parameters.map((p) => (
                <div key={p.id} className="flex flex-col gap-1.5">
                  <label className="text-sm font-medium text-[#344054] flex items-center gap-1.5">
                    <span>{p.name}</span>
                    {p.unit && (
                      <span className="text-xs text-[#98A2B3]">
                        ({p.unit})
                      </span>
                    )}
                    {p.isDefective && (
                      <span className="ml-1 inline-flex items-center rounded-full bg-[#FEF3F2] text-[#B42318] text-[10px] font-bold uppercase tracking-wide px-1.5 py-0.5 ring-1 ring-inset ring-[#B42318]/15">
                        defective
                      </span>
                    )}
                  </label>
                  <TextInput
                    placeholder={`Enter ${p.name.toLowerCase()}`}
                    type="number"
                    step="0.01"
                    value={draft.measurements[p.id] ?? ""}
                    onChange={(e) => setMeasurement(p.id, e.target.value)}
                    classNames={inputCls}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between gap-3 pt-4 border-t border-gray-100">
        <Button
          variant="outline"
          onClick={onCancel}
          classNames={{
            root: "!border-[#D0D5DD] !text-[#344054] hover:!bg-gray-50 !rounded-lg !h-11 !px-6",
          }}
        >
          Cancel
        </Button>
        <Button
          onClick={onContinue}
          classNames={{
            root: "!bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !rounded-lg !h-11 !px-6 !shadow-[0_8px_20px_-8px_rgba(74,58,255,0.6)] !border-0",
          }}
        >
          Continue
        </Button>
      </div>
    </div>
  );
};
