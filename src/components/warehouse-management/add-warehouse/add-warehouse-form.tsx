"use client";

import { useEffect, useState } from "react";
import {
  MultiSelect,
  NumberInput,
  Select,
  Textarea,
  TextInput,
} from "@mantine/core";
import { InfoCircle } from "iconsax-reactjs";

import {
  AdminWarehouseDetail,
  CreateAdminWarehousePayload,
  UpdateAdminWarehousePayload,
  WAREHOUSE_FIELD_MAX,
  WAREHOUSE_TYPE_LABELS,
  WarehouseType,
} from "../../../api/types/admin-warehouses";
import { useCreateAdminWarehouse } from "../../../hooks/admin-warehouses/use-create-admin-warehouse";
import { useUpdateAdminWarehouse } from "../../../hooks/admin-warehouses/use-update-admin-warehouse";
import { useGradingCommodities } from "../../../hooks/grading/use-grading-commodities";
import { MAX_PAGE_SIZE } from "../../../api/types/common";
import { useManagers } from "../../../hooks/managers/use-managers";
import {
  NumberInputValue,
  parseNumberInput,
} from "../../../lib/number-input";
import { FormDrawer, FormSection } from "../../financier-management/parts";
import { Notice } from "../../shared/collateral-ui";
import { Button } from "../../ui/mantine/button";
import { useDrawerDirty } from "../../providers/drawer-provider";
import { semantic } from "../../ui/tokens";
import fieldStyles from "../../ui/mantine/TextInput/text-input.module.css";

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
  capacityMt: NumberInputValue;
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
  // Typed but not saved: a stray click outside or Esc asks first.
  const [edited, setEdited] = useState(false);
  const change = (next: FormState) => {
    setFormData(next);
    setEdited(true);
  };
  const askClose = useDrawerDirty(edited) ?? onClose;

  // Reference data for the create-only multi-selects. Only ACTIVE managers
  // can join a roster; 100 is the backend's list cap.
  const managers = useManagers(
    { status: "ACTIVE", limit: MAX_PAGE_SIZE },
    { enabled: !isEdit }
  );
  const commodities = useGradingCommodities();

  const managerOptions =
    managers.data?.items.map((m) => ({
      value: m.id,
      label: managerLabel(m),
    })) ?? [];
  const managerName = (id: string) =>
    managerOptions.find((o) => o.value === id)?.label;

  const createWarehouse = useCreateAdminWarehouse({ nameOf: managerName });
  const updateWarehouse = useUpdateAdminWarehouse();
  const isSubmitting = createWarehouse.isPending || updateWarehouse.isPending;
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
      // Rosters are edited on the warehouse page, not here: an edit can only
      // add, and removal has its own endpoints and checks.
      managerIds: [],
      commodityIds: [],
    });
    setTouched(false);
  }, [initialWarehouse]);

  const capacity = parseNumberInput(formData.capacityMt);

  const isValid =
    formData.name.trim().length > 0 &&
    formData.code.trim().length > 0 &&
    formData.location.trim().length > 0;

  const handleClose = () => {
    if (isSubmitting) return;
    askClose?.();
  };

  const buildPayload = (): CreateAdminWarehousePayload => ({
    name: formData.name.trim(),
    code: formData.code.trim(),
    location: formData.location.trim(),
    ...(formData.type ? { type: formData.type } : {}),
    ...(formData.state.trim() ? { state: formData.state.trim() } : {}),
    ...(formData.address.trim() ? { address: formData.address.trim() } : {}),
    ...(capacity !== null ? { capacityMt: capacity } : {}),
    ...(formData.managerIds.length ? { managerIds: formData.managerIds } : {}),
    ...(formData.commodityIds.length
      ? { commodityIds: formData.commodityIds }
      : {}),
  });

  /** Details only. State and address go as "" when cleared, so clearing
   *  them sticks. */
  const buildUpdatePayload = (): UpdateAdminWarehousePayload => ({
    name: formData.name.trim(),
    code: formData.code.trim(),
    location: formData.location.trim(),
    ...(formData.type ? { type: formData.type } : {}),
    state: formData.state.trim(),
    address: formData.address.trim(),
    ...(capacity !== null ? { capacityMt: capacity } : {}),
  });

  const handleSubmit = () => {
    setTouched(true);
    if (!isValid) return;

    if (isEdit && initialWarehouse) {
      const payload = buildUpdatePayload();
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
    if (field === "location" && !formData.location.trim()) {
      return "Enter the city or town";
    }
    return undefined;
  };

  return (
    <FormDrawer
      title={isEdit ? "Edit warehouse" : "Add warehouse"}
      description={
        isEdit
          ? "Update the warehouse's details and capacity."
          : "Add the facility, assign managers and link commodities to make it ready for deposits."
      }
      onClose={handleClose}
      closeDisabled={isSubmitting}
      footer={
        <>
          <Button variant="default" onClick={handleClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={handleSubmit}
            loading={isSubmitting}
            disabled={touched && !isValid}
          >
            {isEdit ? "Save changes" : "Create warehouse"}
          </Button>
        </>
      }
    >
      <FormSection
        title="Basic information"
        description="Name, code and type of storage facility."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextInput
            label="Facility name"
            withAsterisk
            placeholder="e.g. Kano Central Depot"
            value={formData.name}
            maxLength={WAREHOUSE_FIELD_MAX.name}
            error={errorOf("name")}
            onChange={(e) =>
              change({ ...formData, name: e.target.value })
            }
          />
          <Select
            label="Type of storage facility"
            placeholder="Select type"
            value={formData.type || null}
            onChange={(value) =>
              change({
                ...formData,
                type: (value ?? "") as WarehouseType | "",
              })
            }
            data={typeOptions}
          />
          <TextInput
            label="Facility code"
            withAsterisk
            placeholder="e.g. WHS-KAN-001"
            value={formData.code}
            maxLength={WAREHOUSE_FIELD_MAX.code}
            error={errorOf("code")}
            onChange={(e) =>
              change({
                ...formData,
                code: e.target.value.toUpperCase(),
              })
            }
            classNames={{ input: "font-mono tracking-wider uppercase" }}
          />
          <NumberInput
            label="Storage capacity (MT)"
            placeholder="e.g. 5,000"
            value={formData.capacityMt}
            onChange={(value) =>
              change({ ...formData, capacityMt: value })
            }
            min={0}
            step={100}
            allowNegative={false}
            hideControls
            thousandSeparator=","
            classNames={fieldStyles}
          />
        </div>
      </FormSection>
      <FormSection
        title="Location"
        description="Where the warehouse is physically located."
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <TextInput
            label="City / Town"
            withAsterisk
            placeholder="e.g. Kano"
            value={formData.location}
            maxLength={WAREHOUSE_FIELD_MAX.location}
            error={errorOf("location")}
            onChange={(e) =>
              change({ ...formData, location: e.target.value })
            }
          />
          <TextInput
            label="State / Region"
            placeholder="e.g. Kano State"
            value={formData.state}
            maxLength={WAREHOUSE_FIELD_MAX.state}
            onChange={(e) =>
              change({ ...formData, state: e.target.value })
            }
          />
        </div>
        <Textarea
          label="Physical address"
          placeholder="e.g. Plot 24, Farm Road, Kano"
          value={formData.address}
          maxLength={WAREHOUSE_FIELD_MAX.address}
          onChange={(e) =>
            change({ ...formData, address: e.target.value })
          }
          autosize
          minRows={2}
          maxRows={4}
        />
      </FormSection>
      {isEdit ? (
        <Notice
          tone="info"
          icon={<InfoCircle size={16} color={semantic.info[700]} variant="Bold" />}
          title="Managers and commodities"
        >
          Assign or remove them in the Managers and Commodities panels on the
          warehouse page.
        </Notice>
      ) : (
        <>
          <FormSection
            title="Managers"
            description="Assign active managers to operate this facility. Optional; you can assign them later."
          >
            <MultiSelect
              placeholder={
                managers.isLoading ? "Loading managers…" : "Search and pick managers"
              }
              value={formData.managerIds}
              onChange={(value) =>
                change({ ...formData, managerIds: value })
              }
              data={managerOptions}
              disabled={managers.isLoading}
              searchable
              clearable
              nothingFoundMessage="No managers"
              classNames={fieldStyles}
            />
          </FormSection>
          <FormSection
            title="Commodities"
            description="Link the commodities this warehouse will accept."
          >
            <MultiSelect
              placeholder={
                commodities.isLoading
                  ? "Loading commodities…"
                  : "Search and pick commodities"
              }
              value={formData.commodityIds}
              onChange={(value) =>
                change({ ...formData, commodityIds: value })
              }
              data={commodityOptions}
              disabled={commodities.isLoading}
              searchable
              clearable
              nothingFoundMessage="No commodities"
              classNames={fieldStyles}
            />
          </FormSection>
        </>
      )}
    </FormDrawer>
  );
};
