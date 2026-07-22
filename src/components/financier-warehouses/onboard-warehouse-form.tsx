"use client";

import { useState } from "react";
import { Select } from "@mantine/core";
import { Buildings2, DocumentText, ShieldTick } from "iconsax-reactjs";

import {
  useAvailableWarehouses,
  useOnboardWarehouse,
} from "@/src/hooks/financier/use-financier-warehouses";
import {
  ActionButton,
  DrawerShell,
  SectionCard,
  fieldClasses,
} from "../shared/collateral-ui";
import {
  DocumentUploadField,
  UploadedDoc,
} from "../shared/document-upload-field";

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

  const options = (available.data ?? []).map((w) => ({
    value: w.id,
    label: [w.name, w.location].filter(Boolean).join(" · "),
  }));

  const canSubmit = Boolean(warehouseId && agreementDoc);

  const submit = () => {
    if (!warehouseId || !agreementDoc) return;
    onboard.mutate(
      { warehouseId, agreementDocUrl: agreementDoc.url },
      { onSuccess: onClose },
    );
  };

  return (
    <DrawerShell
      eyebrow="Coverage"
      title="Onboard a warehouse"
      subtitle="Once the tenant admin approves your signed agreement, clients storing in this warehouse can pledge their receipts to you."
      icon={<Buildings2 size={20} color="#fff" variant="Bold" />}
      onClose={onClose}
      closeDisabled={onboard.isPending}
      footer={
        <>
          <ActionButton
            variant="subtle"
            onClick={onClose}
            disabled={onboard.isPending}
          >
            Cancel
          </ActionButton>
          <ActionButton
            variant="primary"
            onClick={submit}
            disabled={!canSubmit || onboard.isPending}
          >
            {onboard.isPending ? "Submitting…" : "Submit for Approval"}
          </ActionButton>
        </>
      }
    >
      <SectionCard
        icon={<Buildings2 size={16} color="currentColor" variant="Bold" />}
        iconColor="#175CD3"
        iconBg="bg-[#EFF8FF]"
        tint="bg-[radial-gradient(120%_120%_at_100%_0%,#EFF8FF_0%,#FFFFFF_55%)]"
        ring="ring-[#B2DDFF]/40"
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
        icon={<DocumentText size={16} color="currentColor" variant="Bold" />}
        iconColor="#5925DC"
        iconBg="bg-[#F4F3FF]"
        tint="bg-[radial-gradient(120%_120%_at_100%_0%,#F4F3FF_0%,#FFFFFF_55%)]"
        ring="ring-[#E0DDFF]/60"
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

      <div className="flex items-start gap-2.5 rounded-xl bg-[#F9FAFB] border border-gray-100 px-3.5 py-3">
        <ShieldTick size={15} color="#667085" variant="Bold" className="mt-0.5" />
        <p className="text-xs text-[#667085] leading-relaxed">
          Your request goes to the tenant admin for review. You&apos;ll be
          notified when it&apos;s approved — pledges can only target this
          warehouse once the link is active.
        </p>
      </div>
    </DrawerShell>
  );
};
