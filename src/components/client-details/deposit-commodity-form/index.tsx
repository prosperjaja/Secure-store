"use client";

import { useEffect, useMemo, useState } from "react";
import { useDebouncedValue } from "@mantine/hooks";
import { useRouter } from "next/navigation";
import { AxiosError } from "axios";

import { Button } from "../../ui/mantine/button";
import { useDrawerDirty } from "../../providers/drawer-provider";
import {
  FieldErrors,
  WizardBody,
  WizardFooter,
  WizardHeader,
  WizardStepper,
  notifyFieldErrors,
  useFocusFirstInvalid,
} from "../../warehouse-manager-dashboard/register-client-form/ui";
import {
  Step1CommodityDetails,
  measurementKey,
} from "./step1-commodity-details";
import { Step2ReceiptSummary } from "./step2-receipt-summary";
import { DepositIssued, IssuedReceipt } from "./deposit-issued";
import {
  warehouseCommodities,
  wmClientCode,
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
import {
  errorCode,
  notifyInfo,
  resolveErrorMessage,
} from "../../../lib/notifications";
import { ErrorBody, messageForCode } from "../../../lib/error-copy";
import { quantityPrecisionError } from "../../../lib/quantity";
import { depositDateError } from "../../../lib/deposit-date";
import { API_ERR } from "../../../api/types/common";

/** Convert the draft's string-keyed measurements into the numeric map the
 *  backend expects. NaN/empty entries are dropped so the preview endpoint
 *  doesn't 400 on a partial form. */
const toNumericMeasurements = (
  measurements: Record<string, string>,
): Record<string, number> => {
  const out: Record<string, number> = {};
  Object.entries(measurements).forEach(([k, v]) => {
    const n = parseFloat(v);
    if (!Number.isNaN(n)) out[k] = n;
  });
  return out;
};

export interface GradingFailure {
  /** Overrides the box's heading, for refusals that aren't about grading. */
  title?: string;
  message: string;
  /** Parameter names the backend reported as failing. */
  failingParamNames: string[];
}

/** DEPOSIT_FAILS_GRADING's `failingParameters`, by name. */
const failingParameterNames = (error: unknown): string[] => {
  const body = (error as AxiosError | undefined)?.response?.data as
    | ErrorBody
    | undefined;
  return Array.isArray(body?.failingParameters)
    ? body.failingParameters.filter(
        (n): n is string => typeof n === "string" && n.trim() !== ""
      )
    : [];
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

type ClientOption = { value: string; label: string };

/** `errors` without `key` (the same object when it has none). */
const withoutError = (errors: FieldErrors, key: string): FieldErrors => {
  if (!(key in errors)) return errors;
  const rest = { ...errors };
  delete rest[key];
  return rest;
};

/** Drop the errors of fields edited between two drafts. A new warehouse or
 *  commodity resets the fields that hang off it, so theirs go too. */
const withoutEdited = (
  errors: FieldErrors,
  prev: DepositDraft,
  next: DepositDraft,
): FieldErrors => {
  const newWarehouse = prev.warehouseId !== next.warehouseId;
  const newCommodity = newWarehouse || prev.commodityId !== next.commodityId;
  const kept = Object.entries(errors).filter(([key]) => {
    const [scope, parameterId] = key.split(".");
    if (scope === "measurements")
      return (
        !newCommodity &&
        prev.measurements[parameterId] === next.measurements[parameterId]
      );
    if (key === "warehouseId") return !newWarehouse;
    if (key === "commodityId") return !newCommodity;
    if (key === "quantity" || key === "dateOfDeposit")
      return prev[key] === next[key];
    return true;
  });
  return kept.length === Object.keys(errors).length
    ? errors
    : Object.fromEntries(kept);
};

export const DepositCommodityForm = ({
  clientId,
  clientName,
  onClose,
}: DepositCommodityFormProps) => {
  const [currentStep, setCurrentStep] = useState(1);
  const [draft, setDraft] = useState<DepositDraft>(blankDraft);
  const [gradingError, setGradingError] = useState<GradingFailure | null>(null);
  const [pickedClient, setPickedClient] = useState<ClientOption | null>(null);
  // The receipt a successful submit produced; the drawer then shows it,
  // with the next step, instead of closing.
  const [issued, setIssued] = useState<IssuedReceipt | null>(null);
  const router = useRouter();

  // Inline errors from Continue, keyed by field (a measurement by
  // `measurements.<parameter id>`). Each goes as soon as it's edited.
  const [errors, setErrors] = useState<FieldErrors>({});
  const { formRef, focusFirstInvalid } = useFocusFirstInvalid();
  const editDraft = (update: (d: DepositDraft) => DepositDraft) => {
    const next = update(draft);
    setDraft(next);
    setErrors((prev) => withoutEdited(prev, draft, next));
  };

  // What's typed — quantity, date, measurements — would be lost on a stray
  // click outside, so the drawer asks first. Picks are quick to redo.
  // Once the receipt is issued there's nothing left to lose.
  const askClose =
    useDrawerDirty(
      !issued &&
        (Boolean(draft.quantity.trim()) ||
          Boolean(draft.dateOfDeposit) ||
          Object.values(draft.measurements).some((v) => v.trim() !== "")),
    ) ?? onClose;

  // Client picker only when no fixed client was supplied. It searches on
  // the server, where every typed word must match the client code, a name
  // or the login email, so every client can be found, not just the newest
  // page of them (R-24). Once a client is picked the box shows their name,
  // which isn't a search, so the list goes back to the newest clients.
  const pickMode = !clientId;
  const [clientSearch, setClientSearch] = useState("");
  const typedClient = clientSearch.trim();
  const clientQuery = typedClient === pickedClient?.label ? "" : typedClient;
  const [debouncedClientQuery] = useDebouncedValue(clientQuery, 300);
  const {
    data: clientsData,
    isLoading: loadingClients,
    isPlaceholderData: staleClients,
  } = useWmClients(
    pickMode
      ? { search: debouncedClientQuery || undefined, limit: 100 }
      : undefined,
  );
  const searchingClients = clientQuery !== debouncedClientQuery || staleClients;
  const clientOptions = useMemo(() => {
    const found: ClientOption[] = (clientsData?.items ?? []).map((c) => ({
      value: wmClientId(c),
      label: wmClientFullName(c) || wmClientCode(c),
    }));
    // The picked client stays listed when a search doesn't return them, or
    // the field would go blank.
    return pickedClient && !found.some((o) => o.value === pickedClient.value)
      ? [pickedClient, ...found]
      : found;
  }, [clientsData, pickedClient]);
  const pickClient = (id: string) => {
    setPickedClient(clientOptions.find((o) => o.value === id) ?? null);
    setErrors((prev) => withoutError(prev, "client"));
  };
  const effectiveClientId = clientId ?? pickedClient?.value ?? "";
  const effectiveClientName = clientName ?? pickedClient?.label ?? "";

  const { data: warehouses, isLoading: loadingWarehouses } = useWmWarehouses();
  const createDeposit = useCreateWmDeposit();

  const selectedWarehouse = useMemo(
    () => (warehouses ?? []).find((w) => w.id === draft.warehouseId) ?? null,
    [warehouses, draft.warehouseId],
  );

  const commodities: WmAcceptedCommodity[] = useMemo(
    () => warehouseCommodities(selectedWarehouse),
    [selectedWarehouse],
  );

  const selectedCommodity = useMemo(
    () =>
      commodities.find((c) => (c.id ?? c.commodityId) === draft.commodityId) ??
      null,
    [commodities, draft.commodityId],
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
      gradingError.failingParamNames.map((n) => n.toLowerCase()),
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
    // Every problem at once, keyed by field, so each shows on its input.
    const found: FieldErrors = {};
    if (pickMode && !pickedClient) found.client = "Select a client";
    if (!draft.warehouseId) found.warehouseId = "Select a warehouse";
    // The commodity list opens once a warehouse is picked.
    else if (!draft.commodityId) found.commodityId = "Select a commodity";
    const qty = parseFloat(draft.quantity);
    const precision = quantityPrecisionError(
      draft.quantity,
      grading?.unitOfMeasure
    );
    if (!draft.quantity || Number.isNaN(qty) || qty <= 0)
      found.quantity = "Enter a quantity above zero";
    else if (precision) found.quantity = precision;
    const dateError = depositDateError(draft.dateOfDeposit);
    if (dateError) found.dateOfDeposit = dateError;

    const params = grading?.parameters ?? [];
    for (const p of params) {
      const raw = draft.measurements[p.id];
      if (raw === undefined || raw === "" || Number.isNaN(parseFloat(raw)))
        found[measurementKey(p.id)] = "Enter a value";
    }

    setErrors(found);
    if (Object.keys(found).length > 0) {
      focusFirstInvalid();
      return notifyFieldErrors(found);
    }
    if (params.length === 0)
      return notifyInfo(
        "Ask the tenant admin to define them before depositing.",
        "This commodity has no grading parameters"
      );

    setCurrentStep(2);
  };

  // Numeric measurements for both the preview query and the create call.
  const numericMeasurements = useMemo(
    () => toNumericMeasurements(draft.measurements),
    [draft.measurements],
  );

  // Live grading preview — only fires on step 2 (the review screen) where
  // we render the resulting computedGrade badge. Same `scoreSample` code
  // path as createDeposit, so preview and submit can never disagree.
  const previewQuery = useWmDepositGradingPreview(
    currentStep === 2 ? draft.commodityId : null,
    numericMeasurements,
  );

  const previewBlocksSubmit = previewQuery.data?.acceptable === false;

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
        onSuccess: (res) => {
          const receipt = res.responseData;
          setIssued({
            receiptNumber: receipt?.receiptNumber,
            grade: receipt?.computedGrade,
            quantity: receipt?.quantity ?? draft.quantity,
            unit: grading?.unitOfMeasure,
            commodity:
              (selectedCommodity?.name ??
                selectedCommodity?.commodity ??
                grading?.commodity) ||
              undefined,
            clientId: effectiveClientId,
            clientName: effectiveClientName,
          });
        },
        onError: (error) => {
          // Deposits need a fee policy that can price them, or the goods
          // couldn't be withdrawn later (batch 2D, decision D-5).
          const code = errorCode(error);
          if (code === API_ERR.STORAGE_FEE_POLICY_MISSING) {
            setGradingError({
              title: "Storage fees aren't set up here",
              message:
                "No storage fee policy covers this commodity at this warehouse, so the goods couldn't be withdrawn later. Ask your tenant admin to add one, then record the deposit.",
              failingParamNames: [],
            });
            return;
          }
          if (code === API_ERR.FEE_POLICY_UNIT_MISMATCH) {
            setGradingError({
              title: "The storage fee can't price this commodity",
              message:
                "The fee policy here needs this commodity's bag weight or density, or a flat rate. Ask your tenant admin to fix it, then record the deposit.",
              failingParamNames: [],
            });
            return;
          }
          if (code === API_ERR.DEPOSIT_FAILS_GRADING) {
            const body = ((error as AxiosError).response?.data ??
              {}) as ErrorBody;
            setGradingError({
              message: messageForCode(code, body) ?? "",
              failingParamNames: failingParameterNames(error),
            });
            return;
          }
          setGradingError({
            message: resolveErrorMessage(error),
            failingParamNames: [],
          });
        },
      },
    );
  };

  const handleBack = () => {
    setGradingError(null);
    setCurrentStep(1);
  };

  /** Same client and warehouse; the rest starts fresh. */
  const recordAnother = () => {
    setIssued(null);
    setGradingError(null);
    setErrors({});
    setDraft({ ...blankDraft, warehouseId: draft.warehouseId });
    setCurrentStep(1);
  };

  const STEPS = [
    { number: 1, title: "Commodity details", desc: "Where and what" },
    { number: 2, title: "Review and submit", desc: "Generate receipt" },
  ];

  return (
    <div ref={formRef} className="flex h-full flex-col bg-white">
      <WizardHeader
        title={
          effectiveClientName
            ? `Deposit commodity · ${effectiveClientName}`
            : "Deposit commodity"
        }
        description={
          effectiveClientName
            ? "Record a new graded deposit on this client's behalf."
            : "Pick a client, record the deposit and issue a warehouse receipt."
        }
      />

      {issued ? (
        <>
          <WizardBody>
            <DepositIssued receipt={issued} />
          </WizardBody>
          <WizardFooter
            left={
              <Button variant="default" onClick={recordAnother}>
                Record another
              </Button>
            }
            right={
              <>
                {/* From commodity management: the client's page is a
                    natural next stop. On it already, there's no need. */}
                {pickMode && issued.clientId && (
                  <Button
                    variant="default"
                    onClick={() => {
                      router.push(`/clients/${issued.clientId}`);
                      onClose();
                    }}
                  >
                    View client
                  </Button>
                )}
                <Button variant="primary" onClick={onClose}>
                  Done
                </Button>
              </>
            }
          />
        </>
      ) : (
        <>
          <WizardStepper steps={STEPS} current={currentStep} />

          <WizardBody>
            {currentStep === 1 && (
              <Step1CommodityDetails
                draft={draft}
                onChange={editDraft}
                errors={errors}
                showClientPicker={pickMode}
                clients={clientOptions}
                loadingClients={loadingClients}
                searchingClients={searchingClients}
                clientSearch={clientSearch}
                onClientSearchChange={setClientSearch}
                selectedClientId={pickedClient?.value ?? ""}
                onClientChange={pickClient}
                warehouses={warehouses ?? []}
                loadingWarehouses={loadingWarehouses}
                commodities={commodities}
                parameters={grading?.parameters ?? []}
                loadingParams={loadingParams && Boolean(draft.commodityId)}
                paramsError={paramsError && Boolean(draft.commodityId)}
                unitOfMeasure={grading?.unitOfMeasure}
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
              />
            )}
          </WizardBody>

          {currentStep === 1 ? (
            <WizardFooter
              left={
                <Button variant="default" onClick={askClose}>
                  Cancel
                </Button>
              }
              hint={`Step 1 of ${STEPS.length}`}
              right={
                <Button variant="primary" onClick={handleContinue}>
                  Continue
                </Button>
              }
            />
          ) : (
            <WizardFooter
              left={
                <Button
                  variant="default"
                  onClick={handleBack}
                  disabled={createDeposit.isPending}
                >
                  Back
                </Button>
              }
              hint={`Step 2 of ${STEPS.length}`}
              right={
                <Button
                  variant="primary"
                  onClick={handleSubmit}
                  loading={createDeposit.isPending}
                  disabled={previewBlocksSubmit || previewQuery.isLoading}
                >
                  {previewBlocksSubmit
                    ? "Fix measurements to submit"
                    : "Submit deposit"}
                </Button>
              }
            />
          )}
        </>
      )}
    </div>
  );
};
