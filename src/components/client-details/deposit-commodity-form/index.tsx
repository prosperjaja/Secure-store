"use client";

import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import clsx from "clsx";
import { Box } from "iconsax-reactjs";

import { Step1CommodityDetails } from "./step1-commodity-details";
import { Step2ReceiptSummary } from "./step2-receipt-summary";
import {
  warehouseCommodities,
  wmClientFullName,
  wmClientId,
  WmAcceptedCommodity,
  WmGradingParameter,
} from "../../../api/types/wm";
import { useWmWarehouses } from "../../../hooks/wm/use-wm-warehouses";
import { useWmClients } from "../../../hooks/wm/use-wm-clients";
import { useWmCommodityGradingParameters } from "../../../hooks/wm/use-wm-commodity-grading-parameters";
import { useCreateWmDeposit } from "../../../hooks/wm/use-create-wm-deposit";
import { useWmDepositGradingPreview } from "../../../hooks/wm/use-wm-deposit-grading-preview";
import { resolveErrorMessage } from "../../../lib/notifications";

/** Convert the draft's string-keyed measurements into the numeric map the
 *  backend expects. NaN/empty entries are dropped so the preview endpoint
 *  doesn't 400 on a partial form. */
const toNumericMeasurements = (
  measurements: Record<string, string>
): Record<string, number> => {
  const out: Record<string, number> = {};
  Object.entries(measurements).forEach(([k, v]) => {
    const n = parseFloat(v);
    if (!Number.isNaN(n)) out[k] = n;
  });
  return out;
};

export interface GradingFailure {
  message: string;
  /** Parameter names the backend reported as failing. */
  failingParamNames: string[];
}

/** Pull the "Failing: A, B" parameter names out of the backend message. */
const parseFailingParamNames = (message: string): string[] => {
  const m = message.match(/failing:\s*(.+)$/i);
  if (!m) return [];
  return m[1]
    .replace(/[.\s]+$/, "")
    .split(/\s*,\s*/)
    .map((s) => s.trim())
    .filter(Boolean);
};

export interface DepositDraft {
  warehouseId: string;
  commodityId: string;
  quantity: string;
  dateOfDeposit: string;
  /** Keyed by grading-parameter id. */
  measurements: Record<string, string>;
}

interface DepositCommodityFormProps {
  /** Fixed client (client-detail context). Omit to render a client picker. */
  clientId?: string;
  clientName?: string;
  onClose: () => void;
}

const blankDraft: DepositDraft = {
  warehouseId: "",
  commodityId: "",
  quantity: "",
  dateOfDeposit: "",
  measurements: {},
};

export const DepositCommodityForm = ({
  clientId,
  clientName,
  onClose,
}: DepositCommodityFormProps) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [draft, setDraft] = useState<DepositDraft>(blankDraft);
  const [gradingError, setGradingError] = useState<GradingFailure | null>(
    null
  );
  const [pickedClientId, setPickedClientId] = useState<string>("");

  // Client picker only when no fixed client was supplied.
  const pickMode = !clientId;
  const { data: clientsData, isLoading: loadingClients } = useWmClients(
    pickMode ? { limit: 100 } : undefined
  );
  const clientOptions = useMemo(
    () =>
      (clientsData?.items ?? []).map((c) => ({
        value: wmClientId(c),
        label: wmClientFullName(c) || wmClientId(c),
      })),
    [clientsData]
  );
  const effectiveClientId = clientId ?? pickedClientId;
  const effectiveClientName =
    clientName ??
    clientOptions.find((o) => o.value === pickedClientId)?.label ??
    "";

  const { data: warehouses, isLoading: loadingWarehouses } =
    useWmWarehouses();
  const createDeposit = useCreateWmDeposit();

  const selectedWarehouse = useMemo(
    () => (warehouses ?? []).find((w) => w.id === draft.warehouseId) ?? null,
    [warehouses, draft.warehouseId]
  );

  const commodities: WmAcceptedCommodity[] = useMemo(
    () => warehouseCommodities(selectedWarehouse),
    [selectedWarehouse]
  );

  const selectedCommodity = useMemo(
    () =>
      commodities.find(
        (c) => (c.id ?? c.commodityId) === draft.commodityId
      ) ?? null,
    [commodities, draft.commodityId]
  );

  const {
    data: grading,
    isLoading: loadingParams,
    isError: paramsError,
  } = useWmCommodityGradingParameters(draft.commodityId || null);

  // The grading parameters the backend flagged as failing, resolved to the
  // full param (with thresholds) so we can show the WM the target bands.
  const failingParams: WmGradingParameter[] = useMemo(() => {
    if (!gradingError) return [];
    const params = grading?.parameters ?? [];
    const names = new Set(
      gradingError.failingParamNames.map((n) => n.toLowerCase())
    );
    return params.filter((p) => names.has(p.name.trim().toLowerCase()));
  }, [gradingError, grading]);

  // Reset commodity + measurements when the warehouse changes.
  useEffect(() => {
    setDraft((d) => ({
      ...d,
      commodityId: "",
      measurements: {},
    }));
  }, [draft.warehouseId]);

  const handleContinue = () => {
    if (pickMode && !pickedClientId)
      return toast.error("Select a client");
    if (!draft.warehouseId) return toast.error("Select a warehouse");
    if (!draft.commodityId) return toast.error("Select a commodity");
    const qty = parseFloat(draft.quantity);
    if (!draft.quantity || Number.isNaN(qty) || qty <= 0)
      return toast.error("Enter a valid quantity");

    const params = grading?.parameters ?? [];
    if (params.length === 0)
      return toast.error(
        "This commodity has no grading parameters configured"
      );

    for (const p of params) {
      const raw = draft.measurements[p.id];
      if (raw === undefined || raw === "" || Number.isNaN(parseFloat(raw)))
        return toast.error(`Enter a value for ${p.name}`);
    }

    setCurrentStep(2);
  };

  // Numeric measurements for both the preview query and the create call.
  const numericMeasurements = useMemo(
    () => toNumericMeasurements(draft.measurements),
    [draft.measurements]
  );

  // Live grading preview — only fires on step 2 (the review screen) where
  // we render the resulting computedGrade badge. Same `scoreSample` code
  // path as createDeposit, so preview and submit can never disagree.
  const previewQuery = useWmDepositGradingPreview(
    currentStep === 2 ? draft.commodityId : null,
    numericMeasurements
  );

  const previewBlocksSubmit =
    previewQuery.data?.acceptable === false;

  const handleSubmit = () => {
    setGradingError(null);

    createDeposit.mutate(
      {
        clientId: effectiveClientId,
        warehouseId: draft.warehouseId,
        commodityId: draft.commodityId,
        quantity: parseFloat(draft.quantity),
        measurements: numericMeasurements,
        dateOfDeposit: draft.dateOfDeposit || undefined,
      },
      {
        onSuccess: () => onClose(),
        onError: (error) => {
          const message = resolveErrorMessage(error);
          setGradingError({
            message,
            failingParamNames: parseFailingParamNames(message),
          });
        },
      }
    );
  };

  const handleBack = () => {
    setGradingError(null);
    setCurrentStep(1);
  };

  const STEPS = [
    { number: 1, title: "Commodity details", desc: "Where & what" },
    { number: 2, title: "Generate receipt", desc: "Review & submit" },
  ];

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header band */}
      <div className="relative overflow-hidden px-6 pt-6 pb-5 border-b border-gray-100">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-10 w-56 h-56 rounded-full bg-gradient-to-br from-[#7a4cff]/15 via-[#3850d9]/10 to-transparent blur-3xl"
        />
        <div className="relative flex items-center gap-2 mb-4 text-xs font-medium text-[#98A2B3]">
          <span>Warehouse desk</span>
          <span className="text-[#D0D5DD]">/</span>
          <span className="text-[#5925DC] font-semibold">New deposit</span>
        </div>

        <div className="relative flex items-center gap-3">
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br from-[#3850d9] to-[#7a4cff] shadow-[0_10px_22px_-10px_rgba(56,80,217,0.7)] ring-1 ring-inset ring-white/30">
            <Box size={22} color="#fff" variant="Bold" />
          </span>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-xl font-bold tracking-tight text-[#101828]">
              Deposit commodity
              {effectiveClientName ? ` · ${effectiveClientName}` : ""}
            </h2>
            <p className="text-sm text-[#667085]">
              {effectiveClientName
                ? "Record a new graded deposit on this client's behalf"
                : "Pick a client, record the deposit and issue a warehouse receipt"}
            </p>
          </div>
        </div>
      </div>

      {/* Stepper */}
      <div className="flex items-stretch px-6 py-5 bg-[#FBFAFF] border-b border-gray-100">
        {STEPS.map((step, index) => {
          const done = currentStep > step.number;
          const active = currentStep === step.number;
          return (
            <div key={step.number} className="flex items-center flex-1 min-w-0">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={clsx(
                    "relative w-9 h-9 rounded-full flex items-center justify-center text-sm font-bold transition-all duration-300 shrink-0",
                    done &&
                      "bg-gradient-to-br from-[#3850d9] to-[#7a4cff] text-white shadow-[0_8px_18px_-8px_rgba(56,80,217,0.7)]",
                    active &&
                      "bg-white text-[#5925DC] ring-2 ring-[#5925DC] shadow-[0_0_0_4px_rgba(89,37,220,0.12)]",
                    !done && !active && "bg-[#EEF0F4] text-[#98A2B3]"
                  )}
                >
                  {done ? (
                    <svg width="15" height="15" viewBox="0 0 16 16" fill="none">
                      <path
                        d="M13.3332 4L5.99984 11.3333L2.6665 8"
                        stroke="currentColor"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  ) : (
                    step.number
                  )}
                </div>
                <div className="hidden sm:flex flex-col min-w-0">
                  <span
                    className={clsx(
                      "text-sm font-semibold leading-tight truncate transition-colors",
                      done || active ? "text-[#101828]" : "text-[#98A2B3]"
                    )}
                  >
                    {step.title}
                  </span>
                  <span className="text-[11px] text-[#98A2B3] truncate">
                    {step.desc}
                  </span>
                </div>
              </div>
              {index < STEPS.length - 1 && (
                <div className="flex-1 mx-3 h-[3px] rounded-full bg-[#EAECF0] overflow-hidden">
                  <div
                    className={clsx(
                      "h-full rounded-full bg-gradient-to-r from-[#3850d9] to-[#7a4cff] transition-all duration-500",
                      done ? "w-full" : "w-0"
                    )}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto px-6 py-6">
        {currentStep === 1 && (
          <Step1CommodityDetails
            draft={draft}
            onChange={setDraft}
            showClientPicker={pickMode}
            clients={clientOptions}
            loadingClients={loadingClients}
            selectedClientId={pickedClientId}
            onClientChange={setPickedClientId}
            warehouses={warehouses ?? []}
            loadingWarehouses={loadingWarehouses}
            commodities={commodities}
            parameters={grading?.parameters ?? []}
            loadingParams={loadingParams && Boolean(draft.commodityId)}
            paramsError={paramsError && Boolean(draft.commodityId)}
            unitOfMeasure={grading?.unitOfMeasure}
            onContinue={handleContinue}
            onCancel={onClose}
          />
        )}
        {currentStep === 2 && (
          <Step2ReceiptSummary
            draft={draft}
            warehouseName={selectedWarehouse?.name}
            commodityName={
              (selectedCommodity?.name ??
                selectedCommodity?.commodity ??
                grading?.commodity) ||
              "—"
            }
            parameters={grading?.parameters ?? []}
            unitOfMeasure={grading?.unitOfMeasure}
            submitting={createDeposit.isPending}
            gradingError={gradingError}
            failingParams={failingParams}
            preview={previewQuery.data ?? null}
            previewLoading={previewQuery.isLoading}
            previewError={previewQuery.isError}
            submitDisabled={previewBlocksSubmit}
            onBack={handleBack}
            onGenerate={handleSubmit}
          />
        )}
      </div>
    </div>
  );
};
