"use client";

import { useEffect, useMemo, useState } from "react";
import { Modal, Select, Skeleton, Tooltip } from "@mantine/core";
import {
  Add,
  Building,
  Calculator,
  Edit2,
  InfoCircle,
  Refresh,
  Trash,
  Warning2,
} from "iconsax-reactjs";

import { AddParameterModal } from "./add-parameter-modal";
import { AddCommodityModal } from "./add-commodity-modal";
import { ApplyToWarehousesModal } from "./apply-to-warehouses-modal";
import { GradePreviewModal } from "./grade-preview-modal";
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
    null
  );
  const [isAddParameterOpen, setIsAddParameterOpen] = useState(false);
  const [isAddCommodityOpen, setIsAddCommodityOpen] = useState(false);
  const [isApplyOpen, setIsApplyOpen] = useState(false);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);
  const [editingParameter, setEditingParameter] =
    useState<GradingParameter | null>(null);
  const [pendingDelete, setPendingDelete] = useState<GradingParameter | null>(
    null
  );

  const commodities = useGradingCommodities();
  const items = useMemo<GradingCommodity[]>(
    () => commodities.data ?? [],
    [commodities.data]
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
    [items, selectedCommodityId]
  );

  const parameters = useGradingParameters(selectedCommodityId);
  const deleteParameter = useDeleteGradingParameter(selectedCommodityId);

  const gradeKeys = useMemo(
    () =>
      Array.from(
        { length: selectedCommodity?.numberOfGrades ?? 0 },
        (_, i) => gradeKey(i)
      ),
    [selectedCommodity]
  );

  const commodityOptions = items.map((c) => ({
    value: c.id,
    label: c.name,
  }));

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    deleteParameter.mutate(pendingDelete.id, {
      onSuccess: () => setPendingDelete(null),
    });
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-xl font-semibold text-[#101828]">
            Grading Parameters & Range Setup
          </h2>
          <p className="text-sm text-[#667085]">
            Configure grading specifications and acceptable quality ranges for
            each commodity
          </p>
        </div>
        <div className="flex items-center gap-3 flex-wrap">
          <button
            onClick={() => setIsAddCommodityOpen(true)}
            className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
          >
            <Add size={16} color="#344054" />
            Add new commodity
          </button>
          <button
            onClick={() => setIsApplyOpen(true)}
            disabled={
              !selectedCommodity ||
              (parameters.data?.length ?? 0) === 0 ||
              commodities.isLoading
            }
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] rounded-lg hover:bg-[#4338CA] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors shadow-[0_4px_12px_-4px_rgba(79,70,229,0.45)]"
          >
            <Building size={16} color="#fff" variant="Bold" />
            Save & Apply to Warehouses
          </button>
        </div>
      </div>

      {/* Commodities list state */}
      {commodities.isLoading ? (
        <CommoditySelectSkeleton />
      ) : commodities.isError ? (
        <ErrorPanel
          title="Couldn't load commodities"
          onRetry={() => commodities.refetch()}
          isRetrying={commodities.isFetching}
        />
      ) : items.length === 0 ? (
        <EmptyCommodities onAdd={() => setIsAddCommodityOpen(true)} />
      ) : (
        <>
          {/* Commodity selector + summary */}
          <div className="flex items-center gap-4 flex-wrap">
            <span className="text-sm font-medium text-[#344054]">
              Select commodity
            </span>
            <Select
              value={selectedCommodityId}
              onChange={(v) => setSelectedCommodityId(v)}
              data={commodityOptions}
              allowDeselect={false}
              searchable
              classNames={{
                input: "!h-10 !rounded-lg border-[#D0D5DD] !w-56",
              }}
            />
            {selectedCommodity && (
              <CommoditySummary commodity={selectedCommodity} />
            )}
            <button
              type="button"
              onClick={() => setIsPreviewOpen(true)}
              disabled={
                !selectedCommodity ||
                (parameters.data?.length ?? 0) === 0
              }
              className="ml-auto inline-flex items-center gap-2 px-3.5 py-2 text-sm font-semibold rounded-lg text-[#5925DC] bg-[#F4F3FF] hover:bg-[#EAE7FF] ring-1 ring-inset ring-[#E0DDFF] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Calculator size={15} color="#5925DC" variant="Bold" />
              Preview grade
            </button>
          </div>

          {/* Parameters table */}
          <div className="bg-white rounded-xl border border-[#E5E7EB] overflow-hidden">
            {parameters.isLoading ? (
              <ParametersTableSkeleton gradeCount={gradeKeys.length || 3} />
            ) : parameters.isError ? (
              <div className="p-6">
                <ErrorPanel
                  title="Couldn't load parameters"
                  onRetry={() => parameters.refetch()}
                  isRetrying={parameters.isFetching}
                />
              </div>
            ) : (parameters.data?.length ?? 0) === 0 ? (
              <EmptyParameters
                commodityName={selectedCommodity?.name ?? "this commodity"}
                onAdd={() => setIsAddParameterOpen(true)}
              />
            ) : (
              <ParametersTable
                parameters={parameters.data ?? []}
                gradeKeys={gradeKeys}
                onEdit={(p) => setEditingParameter(p)}
                onDelete={(p) => setPendingDelete(p)}
              />
            )}
          </div>

          {/* Add parameter button */}
          {(parameters.data?.length ?? 0) > 0 && (
            <button
              onClick={() => setIsAddParameterOpen(true)}
              className="flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer w-fit transition-colors"
            >
              <Add size={16} color="#344054" />
              Add new parameter
            </button>
          )}
        </>
      )}

      {/* Modals */}
      <AddCommodityModal
        opened={isAddCommodityOpen}
        onClose={() => setIsAddCommodityOpen(false)}
        onCreated={(created) => setSelectedCommodityId(created.id)}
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

const CommoditySummary = ({ commodity }: { commodity: GradingCommodity }) => (
  <div className="flex items-center gap-2 flex-wrap text-xs text-[#475467]">
    <span className="inline-flex items-center px-2 py-1 rounded-md bg-[#F4F3FF] text-[#5925DC] font-semibold ring-1 ring-inset ring-[#E9D7FE]">
      {commodity.code}
    </span>
    <span className="inline-flex items-center px-2 py-1 rounded-md bg-[#EFF8FF] text-[#175CD3] font-semibold ring-1 ring-inset ring-[#B2DDFF]">
      {UNIT_OF_MEASURE_LABELS[commodity.unitOfMeasure] ?? commodity.unitOfMeasure}
    </span>
    <span className="inline-flex items-center px-2 py-1 rounded-md bg-[#ECFDF3] text-[#067647] font-semibold ring-1 ring-inset ring-[#ABEFC6]">
      {GRADING_LOGIC_LABELS[commodity.gradingLogic] ?? commodity.gradingLogic}
    </span>
    <span className="inline-flex items-center px-2 py-1 rounded-md bg-[#FFFAEB] text-[#B54708] font-semibold ring-1 ring-inset ring-[#FEDF89]">
      {commodity.numberOfGrades} grades
    </span>
  </div>
);

const ParametersTable = ({
  parameters,
  gradeKeys,
  onEdit,
  onDelete,
}: {
  parameters: GradingParameter[];
  gradeKeys: string[];
  onEdit: (p: GradingParameter) => void;
  onDelete: (p: GradingParameter) => void;
}) => (
  <div className="w-full min-w-0 overflow-x-auto">
    <table className="w-full min-w-[900px]">
      <thead>
        <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
          <th className="py-3 px-4 text-left text-xs font-medium text-[#667085]">
            Parameter
          </th>
          {gradeKeys.map((g) => (
            <th
              key={g}
              className="py-3 px-4 text-left text-xs font-medium text-[#667085]"
            >
              {g}
            </th>
          ))}
          <th className="py-3 px-4 text-left text-xs font-medium text-[#667085]">
            Unit
          </th>
          <th className="py-3 px-4 text-right text-xs font-medium text-[#667085] w-20" />
        </tr>
      </thead>
      <tbody>
        {parameters.map((param) => (
          <tr
            key={param.id}
            className="border-b last:border-b-0 border-[#E5E7EB] hover:bg-[#FBFAFF]/50 transition-colors"
          >
            <td className="py-3 px-4 text-sm text-[#101828]">
              <div className="flex items-center gap-2">
                <span className="font-medium">{param.name}</span>
                {param.isDefective && (
                  <Tooltip
                    label="Counts toward total defect %"
                    withArrow
                    color="dark"
                  >
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-[#FEF3F2] text-[#B42318] ring-1 ring-inset ring-[#FECDCA]">
                      <Warning2 size={10} color="#B42318" variant="Bold" />
                      Defective
                    </span>
                  </Tooltip>
                )}
              </div>
            </td>
            {gradeKeys.map((g) => {
              const v = param.thresholds?.[g];
              return (
                <td key={g} className="py-3 px-4 text-sm text-[#344054]">
                  {typeof v === "number" ? v : "—"}
                </td>
              );
            })}
            <td className="py-3 px-4 text-sm text-[#667085]">{param.unit}</td>
            <td className="py-3 px-3 text-right">
              <div className="inline-flex items-center gap-1">
                <Tooltip label="Edit parameter" withArrow color="dark">
                  <button
                    type="button"
                    onClick={() => onEdit(param)}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#3850d9] hover:bg-[#F4F3FF] cursor-pointer transition-colors"
                    aria-label={`Edit ${param.name}`}
                  >
                    <Edit2 size={15} color="currentColor" />
                  </button>
                </Tooltip>
                <Tooltip label="Remove parameter" withArrow color="dark">
                  <button
                    type="button"
                    onClick={() => onDelete(param)}
                    className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[#B42318] hover:bg-[#FEF3F2] cursor-pointer transition-colors"
                    aria-label={`Remove ${param.name}`}
                  >
                    <Trash size={16} color="currentColor" />
                  </button>
                </Tooltip>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

const CommoditySelectSkeleton = () => (
  <div className="flex items-center gap-4">
    <Skeleton height={20} width={120} />
    <Skeleton height={40} width={220} radius="md" />
  </div>
);

const ParametersTableSkeleton = ({ gradeCount }: { gradeCount: number }) => (
  <div className="p-4 flex flex-col gap-3">
    {Array.from({ length: 5 }).map((_, rowIdx) => (
      <div key={rowIdx} className="flex items-center gap-3">
        <Skeleton height={20} width={140} />
        {Array.from({ length: gradeCount }).map((_, i) => (
          <Skeleton key={i} height={20} width={50} />
        ))}
        <Skeleton height={20} width={40} />
      </div>
    ))}
  </div>
);

const ErrorPanel = ({
  title,
  onRetry,
  isRetrying,
}: {
  title: string;
  onRetry: () => void;
  isRetrying: boolean;
}) => (
  <div className="flex items-center gap-3 rounded-xl border border-[#FECDCA] bg-[#FEF3F2] px-4 py-3">
    <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white text-[#B42318]">
      <Warning2 size={16} color="currentColor" variant="Bold" />
    </span>
    <div className="flex-1 flex flex-col">
      <span className="text-sm font-semibold text-[#B42318]">{title}</span>
      <span className="text-xs text-[#B42318]/80">
        Please retry — if the problem persists, contact support.
      </span>
    </div>
    <button
      type="button"
      onClick={onRetry}
      disabled={isRetrying}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#B42318] bg-white ring-1 ring-inset ring-[#FECDCA] hover:bg-[#FEF3F2] disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
    >
      <Refresh
        size={12}
        color="currentColor"
        className={isRetrying ? "animate-spin" : undefined}
      />
      {isRetrying ? "Retrying…" : "Retry"}
    </button>
  </div>
);

const EmptyCommodities = ({ onAdd }: { onAdd: () => void }) => (
  <div className="rounded-2xl border border-dashed border-[#D0D5DD] bg-white p-10 flex flex-col items-center text-center gap-3">
    <span className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#F4F3FF] text-[#5925DC]">
      <InfoCircle size={22} color="currentColor" variant="Bold" />
    </span>
    <div>
      <h3 className="text-base font-semibold text-[#101828]">
        No commodities yet
      </h3>
      <p className="text-sm text-[#667085] max-w-sm">
        Add your first commodity to begin defining grading parameters and grade
        ranges.
      </p>
    </div>
    <button
      onClick={onAdd}
      className="mt-1 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] rounded-lg hover:bg-[#4338CA] cursor-pointer transition-colors"
    >
      <Add size={16} color="#fff" />
      Add commodity
    </button>
  </div>
);

const EmptyParameters = ({
  commodityName,
  onAdd,
}: {
  commodityName: string;
  onAdd: () => void;
}) => (
  <div className="p-10 flex flex-col items-center text-center gap-3">
    <span className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#EFF8FF] text-[#175CD3]">
      <InfoCircle size={22} color="currentColor" variant="Bold" />
    </span>
    <div>
      <h3 className="text-base font-semibold text-[#101828]">
        No parameters for {commodityName}
      </h3>
      <p className="text-sm text-[#667085] max-w-sm">
        Add a grading parameter (e.g. Moisture, Foreign Matter) and set its
        threshold for each grade.
      </p>
    </div>
    <button
      onClick={onAdd}
      className="mt-1 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#4F46E5] rounded-lg hover:bg-[#4338CA] cursor-pointer transition-colors"
    >
      <Add size={16} color="#fff" />
      Add parameter
    </button>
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
    <div className="p-6 flex flex-col gap-4">
      <span className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-[#FEF3F2] text-[#B42318] self-start">
        <Warning2 size={22} color="currentColor" variant="Bold" />
      </span>
      <div className="flex flex-col gap-1">
        <h3 className="text-base font-semibold text-[#101828]">
          Remove parameter?
        </h3>
        <p className="text-sm text-[#667085]">
          {parameter?.name
            ? `“${parameter.name}” will be removed from this commodity’s grading set.`
            : "This parameter will be removed from this commodity’s grading set."}{" "}
          This can’t be undone.
        </p>
      </div>
      <div className="flex items-center gap-3 mt-2">
        <button
          type="button"
          onClick={onCancel}
          disabled={isDeleting}
          className="flex-1 px-4 py-2.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={isDeleting}
          className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#B42318] rounded-lg hover:bg-[#912018] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
        >
          {isDeleting && (
            <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-white/40 border-t-white animate-spin" />
          )}
          {isDeleting ? "Removing…" : "Remove"}
        </button>
      </div>
    </div>
  </Modal>
);
