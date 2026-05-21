"use client";

import { useEffect, useState } from "react";
import {
  MultiSelect,
  NumberInput,
  Select,
  Textarea,
  TextInput,
} from "@mantine/core";
import {
  Box1,
  Building,
  CloseCircle,
  Edit2,
  Location,
  People,
} from "iconsax-reactjs";

import {
  AdminWarehouseDetail,
  CreateAdminWarehousePayload,
  UpdateAdminWarehousePayload,
  WAREHOUSE_TYPE_LABELS,
  WarehouseType,
  warehouseAssignedManagers,
  warehouseLinkedCommodities,
} from "../../../api/types/admin-warehouses";
import { useCreateAdminWarehouse } from "../../../hooks/admin-warehouses/use-create-admin-warehouse";
import { useUpdateAdminWarehouse } from "../../../hooks/admin-warehouses/use-update-admin-warehouse";
import { useGradingCommodities } from "../../../hooks/grading/use-grading-commodities";
import { useManagers } from "../../../hooks/managers/use-managers";

type Props = {
  onClose?: () => void;
  onCreated?: (warehouse: AdminWarehouseDetail) => void;
  onUpdated?: (warehouse: AdminWarehouseDetail) => void;
  initialWarehouse?: AdminWarehouseDetail | null;
};

type FormState = {
  name: string;
  code: string;
  type: WarehouseType | "";
  location: string;
  state: string;
  address: string;
  capacityMt: number | "";
  managerIds: string[];
  commodityIds: string[];
};

const INITIAL_STATE: FormState = {
  name: "",
  code: "",
  type: "",
  location: "",
  state: "",
  address: "",
  capacityMt: "",
  managerIds: [],
  commodityIds: [],
};

const typeOptions = (Object.entries(WAREHOUSE_TYPE_LABELS) as [
  WarehouseType,
  string,
][]).map(([value, label]) => ({ value, label }));

const managerLabel = (m: {
  firstName?: string | null;
  lastName?: string | null;
  email?: string | null;
  managerCode?: string | null;
}) => {
  const name = [m.firstName, m.lastName]
    .filter((s): s is string => Boolean(s && s.trim()))
    .join(" ")
    .trim();
  return name || m.managerCode || m.email || "Manager";
};

export const AddWarehouseForm = ({
  onClose,
  onCreated,
  onUpdated,
  initialWarehouse,
}: Props) => {
  const isEdit = Boolean(initialWarehouse);

  const [formData, setFormData] = useState<FormState>(INITIAL_STATE);
  const [touched, setTouched] = useState(false);

  const createWarehouse = useCreateAdminWarehouse();
  const updateWarehouse = useUpdateAdminWarehouse();
  const isSubmitting = createWarehouse.isPending || updateWarehouse.isPending;

  // Reference data for the multi-selects
  const managers = useManagers({ limit: 200 });
  const commodities = useGradingCommodities();

  const managerOptions =
    managers.data?.items.map((m) => ({
      value: m.id,
      label: managerLabel(m),
    })) ?? [];
  const commodityOptions =
    commodities.data?.map((c) => ({ value: c.id, label: c.name })) ?? [];

  // Seed when entering edit mode.
  useEffect(() => {
    if (!initialWarehouse) {
      setFormData(INITIAL_STATE);
      setTouched(false);
      return;
    }
    setFormData({
      name: initialWarehouse.name ?? "",
      code: initialWarehouse.code ?? "",
      type: (initialWarehouse.type as WarehouseType | undefined) ?? "",
      location: initialWarehouse.location ?? "",
      state: initialWarehouse.state ?? "",
      address: initialWarehouse.address ?? "",
      capacityMt:
        typeof initialWarehouse.capacityMt === "number"
          ? initialWarehouse.capacityMt
          : "",
      managerIds: warehouseAssignedManagers(initialWarehouse).map((m) => m.id),
      commodityIds: warehouseLinkedCommodities(initialWarehouse).map((c) => c.id),
    });
    setTouched(false);
  }, [initialWarehouse]);

  const isValid =
    formData.name.trim().length > 0 && formData.code.trim().length > 0;

  const handleClose = () => {
    if (isSubmitting) return;
    onClose?.();
  };

  const buildPayload = (): CreateAdminWarehousePayload => ({
    name: formData.name.trim(),
    code: formData.code.trim(),
    ...(formData.type ? { type: formData.type } : {}),
    ...(formData.location.trim() ? { location: formData.location.trim() } : {}),
    ...(formData.state.trim() ? { state: formData.state.trim() } : {}),
    ...(formData.address.trim() ? { address: formData.address.trim() } : {}),
    ...(typeof formData.capacityMt === "number"
      ? { capacityMt: formData.capacityMt }
      : {}),
    ...(formData.managerIds.length ? { managerIds: formData.managerIds } : {}),
    ...(formData.commodityIds.length
      ? { commodityIds: formData.commodityIds }
      : {}),
  });

  const handleSubmit = () => {
    setTouched(true);
    if (!isValid) return;

    if (isEdit && initialWarehouse) {
      const payload: UpdateAdminWarehousePayload = buildPayload();
      updateWarehouse.mutate(
        { id: initialWarehouse.id, payload },
        {
          onSuccess: (res) => {
            onUpdated?.(res.responseData);
          },
        }
      );
    } else {
      createWarehouse.mutate(buildPayload(), {
        onSuccess: (res) => {
          onCreated?.(res.responseData);
        },
      });
    }
  };

  const errorOf = (field: keyof FormState) => {
    if (!touched) return undefined;
    if (field === "name" && !formData.name.trim()) return "Required";
    if (field === "code" && !formData.code.trim()) return "Required";
    return undefined;
  };

  // Lightweight completion summary for the footer.
  const filledCount = [
    formData.name.trim(),
    formData.code.trim(),
    formData.type,
    formData.location.trim(),
    formData.state.trim(),
    formData.address.trim(),
    typeof formData.capacityMt === "number" ? "y" : "",
    formData.managerIds.length ? "y" : "",
    formData.commodityIds.length ? "y" : "",
  ].filter(Boolean).length;
  const totalFields = 9;

  const inputClasses = {
    label: "text-[12px] font-semibold text-[#344054] mb-1",
    input:
      "!h-10 !rounded-lg !border-[#E4E7EC] focus:!border-[#7a4cff] focus:!ring-2 focus:!ring-[#7a4cff]/15 bg-white transition-shadow",
  } as const;

  return (
    <div className="flex flex-col h-full bg-[#FAFAFC]">
      {/* Gradient header band — matches the receipt/detail modal language */}
      <div
        className="relative px-6 py-5 text-white overflow-hidden flex-shrink-0"
        style={{
          backgroundImage:
            "radial-gradient(at 12% 28%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
        }}
      >
        <div className="pointer-events-none absolute -top-12 -right-8 w-40 h-40 rounded-full bg-[#7a4cff]/30 blur-3xl" />
        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/15 border border-white/20 backdrop-blur flex-shrink-0">
              {isEdit ? (
                <Edit2 size={20} color="#fff" variant="Bold" />
              ) : (
                <Building size={20} color="#fff" variant="Bold" />
              )}
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2 py-0.5 rounded-full text-white/95">
                {isEdit ? "Edit facility" : "New facility"}
              </span>
              <h1 className="text-lg font-bold tracking-tight">
                {isEdit ? "Edit warehouse" : "Create a warehouse facility"}
              </h1>
              <p className="text-xs text-white/70 max-w-md leading-relaxed">
                {isEdit
                  ? "Update the warehouse's details, capacity, managers, or commodities."
                  : "Add the facility, assign managers, and link commodities to make it deposit-ready."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            aria-label="Close"
            className="p-1 rounded-lg hover:bg-white/15 cursor-pointer transition-colors disabled:opacity-60"
          >
            <CloseCircle size={22} color="#fff" variant="Bold" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="px-6 py-5 flex flex-col gap-4">
          {/* Basic info */}
          <SectionCard
            icon={<Building size={16} color="currentColor" variant="Bold" />}
            iconColor="#175CD3"
            iconBg="bg-[#EFF8FF]"
            tint="bg-[radial-gradient(120%_120%_at_100%_0%,#EFF8FF_0%,#FFFFFF_55%)]"
            ring="ring-[#B2DDFF]/40"
            title="Basic information"
            subtitle="Name, code, and storage facility type."
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <TextInput
                label="Facility name"
                withAsterisk
                placeholder="e.g. Kano Central Depot"
                value={formData.name}
                error={errorOf("name")}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                classNames={inputClasses}
              />
              <Select
                label="Type of storage facility"
                placeholder="Select type"
                value={formData.type || null}
                onChange={(value) =>
                  setFormData({
                    ...formData,
                    type: (value ?? "") as WarehouseType | "",
                  })
                }
                data={typeOptions}
                classNames={inputClasses}
              />
              <TextInput
                label="Facility code"
                withAsterisk
                placeholder="e.g. WHS-KAN-001"
                value={formData.code}
                error={errorOf("code")}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    code: e.target.value.toUpperCase(),
                  })
                }
                classNames={{
                  ...inputClasses,
                  input: `${inputClasses.input} font-mono tracking-wider uppercase`,
                }}
              />
              <NumberInput
                label="Storage capacity (MT)"
                placeholder="e.g. 5,000"
                value={formData.capacityMt}
                onChange={(value) =>
                  setFormData({
                    ...formData,
                    capacityMt: typeof value === "number" ? value : "",
                  })
                }
                min={0}
                step={100}
                hideControls
                thousandSeparator=","
                classNames={inputClasses}
              />
            </div>
          </SectionCard>

          {/* Location */}
          <SectionCard
            icon={<Location size={16} color="currentColor" variant="Bold" />}
            iconColor="#B54708"
            iconBg="bg-[#FFFAEB]"
            tint="bg-[radial-gradient(120%_120%_at_100%_0%,#FFF6E1_0%,#FFFFFF_55%)]"
            ring="ring-[#FEDF89]/50"
            title="Location"
            subtitle="Where the warehouse is physically located."
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <TextInput
                label="City / Town"
                placeholder="e.g. Kano"
                value={formData.location}
                onChange={(e) =>
                  setFormData({ ...formData, location: e.target.value })
                }
                classNames={inputClasses}
              />
              <TextInput
                label="State / Region"
                placeholder="e.g. Kano State"
                value={formData.state}
                onChange={(e) =>
                  setFormData({ ...formData, state: e.target.value })
                }
                classNames={inputClasses}
              />
            </div>
            <Textarea
              label="Physical address"
              placeholder="e.g. Plot 24, Farm Road, Kano"
              value={formData.address}
              onChange={(e) =>
                setFormData({ ...formData, address: e.target.value })
              }
              autosize
              minRows={2}
              maxRows={4}
              classNames={{
                label: inputClasses.label,
                input:
                  "!rounded-lg !border-[#E4E7EC] focus:!border-[#7a4cff] focus:!ring-2 focus:!ring-[#7a4cff]/15 bg-white transition-shadow",
              }}
            />
          </SectionCard>

          {/* Managers */}
          <SectionCard
            icon={<People size={16} color="currentColor" variant="Bold" />}
            iconColor="#5925DC"
            iconBg="bg-[#F4F3FF]"
            tint="bg-[radial-gradient(120%_120%_at_100%_0%,#F4F3FF_0%,#FFFFFF_55%)]"
            ring="ring-[#E9D7FE]/60"
            title="Managers"
            subtitle="Assign one or more managers to operate this facility. Optional — you can assign them later."
            count={formData.managerIds.length}
          >
            <MultiSelect
              placeholder={
                managers.isLoading ? "Loading managers…" : "Search and pick managers"
              }
              value={formData.managerIds}
              onChange={(value) =>
                setFormData({ ...formData, managerIds: value })
              }
              data={managerOptions}
              disabled={managers.isLoading}
              searchable
              clearable
              nothingFoundMessage="No managers"
              classNames={{
                input:
                  "!min-h-10 !rounded-lg !border-[#E4E7EC] focus:!border-[#7a4cff] focus:!ring-2 focus:!ring-[#7a4cff]/15 bg-white transition-shadow",
                pill:
                  "!bg-[#F4F3FF] !text-[#5925DC] !border !border-[#E9D7FE] !font-semibold",
              }}
            />
          </SectionCard>

          {/* Commodities */}
          <SectionCard
            icon={<Box1 size={16} color="currentColor" variant="Bold" />}
            iconColor="#067647"
            iconBg="bg-[#ECFDF3]"
            tint="bg-[radial-gradient(120%_120%_at_100%_0%,#ECFDF3_0%,#FFFFFF_55%)]"
            ring="ring-[#ABEFC6]/60"
            title="Commodities"
            subtitle="Link the commodities this warehouse will accept."
            count={formData.commodityIds.length}
          >
            <MultiSelect
              placeholder={
                commodities.isLoading
                  ? "Loading commodities…"
                  : "Search and pick commodities"
              }
              value={formData.commodityIds}
              onChange={(value) =>
                setFormData({ ...formData, commodityIds: value })
              }
              data={commodityOptions}
              disabled={commodities.isLoading}
              searchable
              clearable
              nothingFoundMessage="No commodities"
              classNames={{
                input:
                  "!min-h-10 !rounded-lg !border-[#E4E7EC] focus:!border-[#7a4cff] focus:!ring-2 focus:!ring-[#7a4cff]/15 bg-white transition-shadow",
                pill:
                  "!bg-[#ECFDF3] !text-[#067647] !border !border-[#ABEFC6] !font-semibold",
              }}
            />
          </SectionCard>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-[#E5E7EB] bg-white px-6 py-3.5 flex items-center justify-between gap-3 flex-shrink-0">
        <div className="flex items-center gap-2 text-xs">
          <div className="relative w-24 h-1.5 rounded-full bg-[#F2F4F7] overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-[#3850d9] to-[#7a4cff] transition-[width] duration-300"
              style={{ width: `${(filledCount / totalFields) * 100}%` }}
            />
          </div>
          <span className="font-semibold text-[#344054] tabular-nums">
            {filledCount}/{totalFields}
          </span>
          <span className="text-[#667085]">fields filled</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleClose}
            disabled={isSubmitting}
            className="px-4 py-2 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={isSubmitting || (touched && !isValid)}
            className="inline-flex items-center justify-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] rounded-lg shadow-[0_4px_14px_-4px_rgba(74,58,255,0.5)] hover:shadow-[0_6px_18px_-4px_rgba(74,58,255,0.6)] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-shadow min-w-[170px]"
          >
            {isSubmitting && (
              <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
            )}
            {isSubmitting
              ? isEdit
                ? "Saving…"
                : "Creating…"
              : isEdit
              ? "Save changes"
              : "Create warehouse"}
          </button>
        </div>
      </div>
    </div>
  );
};

type SectionCardProps = {
  icon: React.ReactNode;
  iconColor: string;
  iconBg: string;
  tint: string;
  ring: string;
  title: string;
  subtitle: string;
  count?: number;
  children: React.ReactNode;
};

const SectionCard = ({
  icon,
  iconColor,
  iconBg,
  tint,
  ring,
  title,
  subtitle,
  count,
  children,
}: SectionCardProps) => (
  <section
    className={`relative ${tint} rounded-2xl border border-gray-200/70 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden`}
  >
    <header className="flex items-start gap-3 px-4 pt-4 pb-3">
      <span
        className={`inline-flex items-center justify-center w-8 h-8 rounded-lg ${iconBg} ring-1 ring-inset ${ring} flex-shrink-0`}
        style={{ color: iconColor }}
      >
        {icon}
      </span>
      <div className="flex-1 flex flex-col leading-tight">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-bold text-[#101828]">{title}</h2>
          {typeof count === "number" && count > 0 && (
            <span
              className="inline-flex items-center justify-center min-w-[20px] h-[18px] px-1.5 text-[10px] font-bold rounded-full tabular-nums"
              style={{
                backgroundColor: `${iconColor}1A`,
                color: iconColor,
              }}
            >
              {count}
            </span>
          )}
        </div>
        <p className="text-xs text-[#667085] mt-0.5">{subtitle}</p>
      </div>
    </header>
    <div className="px-4 pb-4 flex flex-col gap-3 bg-white/60 backdrop-blur-[2px] mx-2 mb-2 rounded-xl border border-white/80 pt-3">
      {children}
    </div>
  </section>
);
