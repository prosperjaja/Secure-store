"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal, Select, Skeleton, Tooltip } from "@mantine/core";
import { Add, Building, Calculator, Edit2, Trash } from "iconsax-reactjs";

import { AddParameterModal } from "./add-parameter-modal";
import { AddCommodityModal } from "./add-commodity-modal";
import { ApplyToWarehousesModal } from "./apply-to-warehouses-modal";
import { GradePreviewModal } from "./grade-preview-modal";
import { ModalFooter, ModalHeader, PanelHeader } from "./panel-parts";
import { Button } from "../../ui/mantine/button";
import { Card } from "../../ui/page";
import { Column, DataTable } from "../../ui/data-table";
import { StatusBadge } from "../../ui/status-badge";
import { gray, semantic } from "../../ui/tokens";
import { EmptyState } from "../../shared/empty-state";
import {
  GRADING_LOGIC_LABELS,
  GradingCommodity,
  GradingParameter,
  UNIT_OF_MEASURE_LABELS,
} from "../../../api/types/grading";
import { useGradingCommodities } from "../../../hooks/grading/use-grading-commodities";
import { useGradingParameters } from "../../../hooks/grading/use-grading-parameters";
import { useDeleteGradingParameter } from "../../../hooks/grading/use-delete-grading-parameter";

const gradeKey = (index: number) => `Grade ${index + 1}`;

export const GradingSettings = () => {
  const [selectedCommodityId, setSelectedCommodityId] = useState<string | null>(
    null,
  );
  const [isAddParameterOpen, setIsAddParameterOpen] = useState(false);
  const [isAddCommodityOpen, setIsAddCommodityOpen] = useState(false);
  const [isApplyOpen, setIsApplyOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [isEditCommodityOpen, setIsEditCommodityOpen] = useState(false);
  const [editingParameter, setEditingParameter] =
    useState<GradingParameter | null>(null);
  const [pendingDelete, setPendingDelete] = useState<GradingParameter | null>(
    null,
  );

  const commodities = useGradingCommodities();
  const items = useMemo<GradingCommodity[]>(
    () => commodities.data ?? [],
    [commodities.data],
  );

  // Auto-select the first commodity once the list loads, but don't override
  // an explicit user choice.
  useEffect(() => {
    if (!selectedCommodityId && items.length > 0) {
      setSelectedCommodityId(items[0].id);
    }
    if (
      selectedCommodityId &&
      items.length > 0 &&
      !items.some((c) => c.id === selectedCommodityId)
    ) {
      // The previously-selected commodity was removed — fall back to first.
      setSelectedCommodityId(items[0].id);
    }
  }, [items, selectedCommodityId]);

  const selectedCommodity: GradingCommodity | null = useMemo(
    () => items.find((c) => c.id === selectedCommodityId) ?? null,
    [items, selectedCommodityId],
  );

  const parameters = useGradingParameters(selectedCommodityId);
  const deleteParameter = useDeleteGradingParameter(selectedCommodityId);
  const parameterCount = parameters.data?.length ?? 0;

  const gradeKeys = useMemo(
    () =>
      Array.from({ length: selectedCommodity?.numberOfGrades ?? 0 }, (_, i) =>
        gradeKey(i),
      ),
    [selectedCommodity],
  );

  const commodityOptions = items.map((c) => ({
    value: c.id,
    label: c.name,
  }));

  const columns = useMemo<Column<GradingParameter>[]>(
    () => [
      {
        key: "name",
        header: "Parameter",
        cell: (p) => (
          <div className="flex items-center gap-2 whitespace-nowrap">
            <span className="font-medium text-gray-900">{p.name}</span>
            {p.isDefective && (
              <Tooltip label="Counts toward total defect %" withArrow>
                <span>
                  <StatusBadge tone="danger" label="Defective" />
                </span>
              </Tooltip>
            )}
          </div>
        ),
      },
      ...gradeKeys.map<Column<GradingParameter>>((g) => ({
        key: g,
        header: g,
        align: "right",
        cell: (p) => {
          const v = p.thresholds?.[g];
          return typeof v === "number" ? v : "—";
        },
      })),
      {
        key: "unit",
        header: "Unit",
        cell: (p) => <span className="text-gray-500">{p.unit}</span>,
      },
      {
        key: "actions",
        header: (
        // `relative` keeps the absolutely-positioned sr-only label inside
        // the table's scroll box so it can't widen the page.
        <span className="relative">
          <span className="sr-only">Actions</span>
        </span>
      ),
        align: "right",
        className: "w-24",
        cell: (p) => (
          <div className="inline-flex items-center gap-1">
            <Tooltip label="Edit parameter" withArrow>
              <button
                type="button"
                onClick={() => setEditingParameter(p)}
                aria-label={`Edit ${p.name}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-gray-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-600/40"
              >
                <Edit2 size={16} color={gray[600]} />
              </button>
            </Tooltip>
            <Tooltip label="Remove parameter" withArrow>
              <button
                type="button"
                onClick={() => setPendingDelete(p)}
                aria-label={`Remove ${p.name}`}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-danger-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-danger-500/40"
              >
                <Trash size={16} color={semantic.danger[700]} />
              </button>
            </Tooltip>
          </div>
        ),
      },
    ],
    [gradeKeys],
  );

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    deleteParameter.mutate(pendingDelete.id, {
      onSuccess: () => setPendingDelete(null),
    });
  };

  return (
    <div className="flex flex-col gap-6">
      <PanelHeader
        title="Grading parameters"
        description="Set the grading parameters and acceptable ranges for each grade of every commodity."
        actions={
          <>
            <Button
              variant="default"
              size="sm"
              onClick={() => setIsAddCommodityOpen(true)}
              leftSection={<Add size={16} color={gray[700]} />}
            >
              Add commodity
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setIsApplyOpen(true)}
              disabled={
                !selectedCommodity ||
                parameterCount === 0 ||
                commodities.isLoading
              }
              leftSection={<Building size={16} color="currentColor" />}
            >
              Apply to warehouses
            </Button>
          </>
        }
      />

      {commodities.isLoading ? (
        <div className="flex flex-col gap-3">
          <Skeleton height={36} width={260} radius="md" />
          <Skeleton height={220} radius="lg" />
        </div>
      ) : commodities.isError ? (
        <Card>
          <EmptyState
            tone="error"
            title="Couldn't load commodities"
            description="Something went wrong talking to the server."
            action={
              <Button
                variant="default"
                size="sm"
                onClick={() => commodities.refetch()}
                loading={commodities.isFetching}
              >
                Try again
              </Button>
            }
          />
        </Card>
      ) : items.length === 0 ? (
        <Card>
          <EmptyState
            title="No commodities yet"
            description="Add your first commodity to start defining grading parameters and grade ranges."
            action={
              <Button
                variant="primary"
                size="sm"
                onClick={() => setIsAddCommodityOpen(true)}
                leftSection={<Add size={16} color="currentColor" />}
              >
                Add commodity
              </Button>
            }
          />
        </Card>
      ) : (
        <section className="flex flex-col gap-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <Select
                aria-label="Commodity"
                value={selectedCommodityId}
                onChange={(v) => setSelectedCommodityId(v)}
                data={commodityOptions}
                allowDeselect={false}
                searchable
                className="w-full sm:w-60"
              />
              {selectedCommodity && (
                <CommoditySummary commodity={selectedCommodity} />
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="default"
                size="sm"
                onClick={() => setIsEditCommodityOpen(true)}
                disabled={!selectedCommodity}
                leftSection={<Edit2 size={16} color="currentColor" />}
              >
                Edit commodity
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => setIsPreviewOpen(true)}
                disabled={!selectedCommodity || parameterCount === 0}
                leftSection={<Calculator size={16} color="currentColor" />}
              >
                Preview grade
              </Button>
              <Button
                variant="default"
                size="sm"
                onClick={() => setIsAddParameterOpen(true)}
                disabled={!selectedCommodity}
                leftSection={<Add size={16} color="currentColor" />}
              >
                Add parameter
              </Button>
            </div>
          </div>

          <DataTable
            columns={columns}
            rows={parameters.data}
            getRowId={(p) => p.id}
            loading={parameters.isLoading}
            error={parameters.isError}
            onRetry={() => parameters.refetch()}
            minWidth={Math.max(560, 320 + gradeKeys.length * 96)}
            skeletonRows={5}
            empty={{
              title: `No parameters for ${selectedCommodity?.name ?? "this commodity"}`,
              description:
                "Add a grading parameter, such as moisture or foreign matter, and set its threshold for each grade.",
              action: (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setIsAddParameterOpen(true)}
                  leftSection={<Add size={16} color="currentColor" />}
                >
                  Add parameter
                </Button>
              ),
            }}
          />
        </section>
      )}

      {/* Modals */}
      <AddCommodityModal
        opened={isAddCommodityOpen}
        onClose={() => setIsAddCommodityOpen(false)}
        onCreated={(created) => setSelectedCommodityId(created.id)}
      />

      <AddCommodityModal
        opened={isEditCommodityOpen}
        onClose={() => setIsEditCommodityOpen(false)}
        commodity={selectedCommodity}
      />

      <AddParameterModal
        opened={isAddParameterOpen}
        onClose={() => setIsAddParameterOpen(false)}
        commodity={selectedCommodity}
      />

      <AddParameterModal
        opened={Boolean(editingParameter)}
        onClose={() => setEditingParameter(null)}
        commodity={selectedCommodity}
        parameter={editingParameter}
      />

      <DeleteParameterModal
        parameter={pendingDelete}
        isDeleting={deleteParameter.isPending}
        onCancel={() => {
          if (deleteParameter.isPending) return;
          setPendingDelete(null);
        }}
        onConfirm={handleConfirmDelete}
      />

      <ApplyToWarehousesModal
        opened={isApplyOpen}
        onClose={() => setIsApplyOpen(false)}
        commodity={selectedCommodity}
      />

      <GradePreviewModal
        opened={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        commodity={selectedCommodity}
        parameters={parameters.data ?? []}
      />
    </div>
  );
};

/* ───────────────────────── Sub-components ───────────────────────── */

const SummaryItem = ({ children }: { children: React.ReactNode }) => (
  <span className="inline-flex items-center rounded-md bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
    {children}
  </span>
);

const CommoditySummary = ({ commodity }: { commodity: GradingCommodity }) => (
  <div className="flex flex-wrap items-center gap-1.5">
    <span className="inline-flex items-center rounded-md bg-brand-50 px-2 py-0.5 font-mono text-xs font-medium text-brand-700">
      {commodity.code}
    </span>
    <SummaryItem>
      {UNIT_OF_MEASURE_LABELS[commodity.unitOfMeasure] ??
        commodity.unitOfMeasure}
    </SummaryItem>
    <SummaryItem>
      {GRADING_LOGIC_LABELS[commodity.gradingLogic] ?? commodity.gradingLogic}
    </SummaryItem>
    <SummaryItem>
      <span className="tabular-nums">{commodity.numberOfGrades}</span>
      &nbsp;grades
    </SummaryItem>
    {/* What storage fees weigh with. */}
    {commodity.standardBagWeightKg ? (
      <SummaryItem>
        <span className="tabular-nums">{commodity.standardBagWeightKg}</span>
        &nbsp;kg bags
      </SummaryItem>
    ) : null}
    {commodity.standardDensityKgPerLitre ? (
      <SummaryItem>
        <span className="tabular-nums">{commodity.standardDensityKgPerLitre}</span>
        &nbsp;kg/L
      </SummaryItem>
    ) : null}
  </div>
);

const DeleteParameterModal = ({
  parameter,
  isDeleting,
  onCancel,
  onConfirm,
}: {
  parameter: GradingParameter | null;
  isDeleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) => (
  <Modal
    opened={Boolean(parameter)}
    onClose={onCancel}
    withCloseButton={false}
    centered
    size="sm"
    radius="lg"
    padding={0}
    closeOnClickOutside={!isDeleting}
    closeOnEscape={!isDeleting}
  >
    <ModalHeader
      title="Remove parameter?"
      description={
        <>
          {parameter?.name
            ? `“${parameter.name}” will be removed from this commodity’s grading set.`
            : "This parameter will be removed from this commodity’s grading set."}{" "}
          This can’t be undone.
        </>
      }
      onClose={onCancel}
      closeDisabled={isDeleting}
    />
    <ModalFooter>
      <Button variant="default" onClick={onCancel} disabled={isDeleting}>
        Cancel
      </Button>
      <Button variant="danger" onClick={onConfirm} loading={isDeleting}>
        Remove
      </Button>
    </ModalFooter>
  </Modal>
);
