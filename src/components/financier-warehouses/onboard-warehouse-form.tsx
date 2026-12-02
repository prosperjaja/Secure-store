"use client";

import { useState } from "react";
import { Select } from "@mantine/core";
import { Buildings2, DocumentText, InfoCircle } from "iconsax-reactjs";

import {
  useAvailableWarehouses,
  useOnboardWarehouse,
} from "@/src/hooks/financier/use-financier-warehouses";
import {
  DrawerShell,
  SectionCard,
  fieldClasses,
} from "../shared/collateral-ui";
import {
  DocumentUploadField,
  UploadedDoc,
} from "../shared/document-upload-field";
import { Button } from "../ui/mantine/button";
import { brand, gray } from "../ui/tokens";
import { closeIfStale } from "../../lib/conflicts";

type OnboardWarehouseFormProps = {
  onClose: () => void;
};

/**
 * Drawer content: financier submits a warehouse-onboarding request — pick a
 * warehouse, upload the signed agreement, submit. The link stays "Awaiting
 * approval" until the tenant admin approves it (decision Q3).
 */
export const OnboardWarehouseForm = ({ onClose }: OnboardWarehouseFormProps) => {
  const available = useAvailableWarehouses(true);
  const onboard = useOnboardWarehouse();

  const [warehouseId, setWarehouseId] = useState<string | null>(null);
  const [agreementDoc, setAgreementDoc] = useState<UploadedDoc | null>(null);

  // Warehouse names repeat across organisations, so each option names its
  // organisation too.
  const options = (available.data ?? []).map((w) => ({
    value: w.id,
    label: [w.name, w.location, w.tenantName].filter(Boolean).join(" · "),
  }));

  const canSubmit = Boolean(warehouseId && agreementDoc);

  const submit = () => {
    if (!warehouseId || !agreementDoc) return;
    onboard.mutate(
      { warehouseId, agreementDocUrl: agreementDoc.url },
      // Already pending or onboarded (WAREHOUSE_LINK_ALREADY_*): the list
      // behind this drawer refreshes to show it.
      { onSuccess: onClose, onError: closeIfStale(onClose) },
    );
  };

  return (
    <DrawerShell
      eyebrow="Coverage"
      title="Onboard a warehouse"
      subtitle="Once the tenant admin approves your signed agreement, clients storing in this warehouse can pledge their receipts to you."
      icon={<Buildings2 size={20} color="#fff" />}
      onClose={onClose}
      closeDisabled={onboard.isPending}
      footer={
        <>
          <Button
            variant="default"
            onClick={onClose}
            disabled={onboard.isPending}
          >
            Cancel
          </Button>
          <Button
            variant="primary"
            onClick={submit}
            disabled={!canSubmit}
            loading={onboard.isPending}
          >
            Submit for approval
          </Button>
        </>
      }
    >
      <SectionCard
        icon={<Buildings2 size={16} color={brand[700]} />}
        iconColor={brand[700]}
        iconBg="bg-brand-50"
        tint="bg-white"
        ring="ring-gray-200"
        title="Warehouse"
        subtitle="Pick the facility you want to receive pledges from."
      >
        <Select
          label="Warehouse"
          withAsterisk
          placeholder={
            available.isLoading
              ? "Loading warehouses…"
              : options.length === 0
                ? "No warehouses available to onboard"
                : "Select a warehouse"
          }
          data={options}
          value={warehouseId}
          onChange={setWarehouseId}
          searchable
          disabled={available.isLoading || options.length === 0}
          classNames={fieldClasses}
        />
      </SectionCard>

      <SectionCard
        icon={<DocumentText size={16} color={brand[700]} />}
        iconColor={brand[700]}
        iconBg="bg-brand-50"
        tint="bg-white"
        ring="ring-gray-200"
        title="Signed agreement"
        subtitle="The collateral-management agreement covering this warehouse."
      >
        <DocumentUploadField
          kind="AGREEMENT_DOC"
          label="Signed agreement"
          value={agreementDoc}
          onChange={setAgreementDoc}
          disabled={onboard.isPending}
        />
      </SectionCard>

      <div className="flex items-start gap-2.5 rounded-lg border border-gray-200 bg-white px-3.5 py-3">
        <InfoCircle size={16} color={gray[500]} className="mt-0.5 shrink-0" />
        <p className="text-sm text-gray-500">
          Your request goes to the tenant admin for review. You&apos;ll be
          notified when it&apos;s approved. Pledges can only target this
          warehouse once the link is active.
        </p>
      </div>
    </DrawerShell>
  );
};
