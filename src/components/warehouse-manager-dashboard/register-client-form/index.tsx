"use client";

import { useMemo, useState } from "react";
import clsx from "clsx";
import { toast } from "sonner";
import { ProfileAdd } from "iconsax-reactjs";

import { Button } from "../../ui/mantine/button";
import { useDrawerContext } from "../../providers/drawer-provider";
import { ClientRegistrationFormData } from "../../../types/client-registration";
import {
  CreateWmClientPayload,
  UpdateWmClientPayload,
  WmClient,
  WmClientCredentials,
  extractWmClientCredentials,
  warehouseCommodities,
  wmClientFullName,
  wmClientId,
} from "../../../api/types/wm";
import { useCreateWmClient } from "../../../hooks/wm/use-create-wm-client";
import { useUpdateWmClient } from "../../../hooks/wm/use-update-wm-client";
import { useWmWarehouses } from "../../../hooks/wm/use-wm-warehouses";

import { Step1PersonalInformation } from "./step1-personal-information";
import { Step2ContactInformation } from "./step2-contact-information";
import { Step3BankDetails } from "./step3-bank-details";
import { Step4AccountLinking } from "./step4-account-linking";
import { ClientCredentialsModal } from "./client-credentials-modal";

type Step = 1 | 2 | 3 | 4;

const trimmed = (s?: string | null) => (s && s.trim() ? s.trim() : undefined);

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Edit-mode prefill: WmClient → form shape. */
const clientToFormData = (c: WmClient): ClientRegistrationFormData => {
  // Detail/list responses only return a joined `name` — split it so the
  // required first/last fields are populated for the PATCH.
  const parts = (c.name ?? "").trim().split(/\s+/).filter(Boolean);
  const firstName = c.firstName ?? parts[0] ?? undefined;
  const lastName =
    c.lastName ?? (parts.length > 1 ? parts.slice(1).join(" ") : undefined);

  // Multi-commodity is canonical now. Read `focusCommodities[]` first; fall
  // back to the legacy single-id / nested-object shapes for tolerance with
  // older payloads that pre-date the migration.
  const focusIds = Array.isArray(c.focusCommodities)
    ? c.focusCommodities
        .map((f) => f?.id)
        .filter((id): id is string => Boolean(id))
    : [];
  const legacyFocus =
    typeof c.focusCommodity === "object" && c.focusCommodity
      ? c.focusCommodity.id
      : typeof c.focusCommodity === "string"
      ? c.focusCommodity
      : undefined;
  const fallbackId = c.focusCommodityId ?? legacyFocus ?? undefined;
  const focusCommodityIds =
    focusIds.length > 0 ? focusIds : fallbackId ? [fallbackId] : undefined;

  return {
    firstName,
    lastName,
    email: c.email ?? undefined,
    phoneNumber: c.phone ?? c.phoneNumber ?? undefined,
    residentialAddress: c.residentialAddress ?? undefined,
    focusCommodityIds,
    occupation: c.occupation ?? undefined,
    type: (c.type as string) ?? undefined,
    accountName: c.bank?.accountName ?? undefined,
    accountNumber: c.bank?.accountNumber ?? undefined,
    bankName: c.bank?.bankName ?? undefined,
    nokFullName: c.nextOfKin?.fullName ?? undefined,
    nokAddress: c.nextOfKin?.address ?? undefined,
    nokPhone: c.nextOfKin?.phone ?? undefined,
    nokEmail: c.nextOfKin?.email ?? undefined,
    nokRelationship: c.nextOfKin?.relationship ?? undefined,
  };
};

const toCreatePayload = (
  d: ClientRegistrationFormData
): CreateWmClientPayload => ({
  firstName: trimmed(d.firstName) ?? "",
  lastName: trimmed(d.lastName) ?? "",
  email: trimmed(d.email) ?? "",
  phoneNumber: trimmed(d.phoneNumber) ?? "",
  gender: trimmed(d.gender)?.toUpperCase(),
  dateOfBirth: trimmed(d.dateOfBirth),
  type: trimmed(d.type),
  occupation: trimmed(d.occupation),
  description: trimmed(d.description),
  nationality: trimmed(d.nationality),
  stateOfOrigin: trimmed(d.stateOfOrigin),
  lga: trimmed(d.lga),
  nationalId: trimmed(d.nationalId),
  residentialAddress: trimmed(d.residentialAddress),
  focusCommodityIds:
    Array.isArray(d.focusCommodityIds) && d.focusCommodityIds.length > 0
      ? d.focusCommodityIds
      : undefined,
  bankAccountName: trimmed(d.accountName),
  bankAccountNumber: trimmed(d.accountNumber),
  bankName: trimmed(d.bankName),
  nokFullName: trimmed(d.nokFullName),
  nokAddress: trimmed(d.nokAddress),
  nokPhone: trimmed(d.nokPhone),
  nokEmail: trimmed(d.nokEmail),
  nokRelationship: trimmed(d.nokRelationship),
});

const toUpdatePayload = (
  d: ClientRegistrationFormData
): UpdateWmClientPayload => {
  const p = toCreatePayload(d) as Partial<CreateWmClientPayload>;
  delete p.email;
  delete p.gender;
  delete p.dateOfBirth;
  return p as UpdateWmClientPayload;
};

interface RegisterClientFormProps {
  /** When provided the form runs in edit mode (PATCH instead of POST). */
  initialClient?: WmClient | null;
}

export const RegisterClientForm = ({
  initialClient,
}: RegisterClientFormProps) => {
  const isEdit = Boolean(initialClient);
  const [currentStep, setCurrentStep] = useState<Step>(1);
  const [formData, setFormData] = useState<ClientRegistrationFormData>(
    initialClient ? clientToFormData(initialClient) : {}
  );
  const [credentials, setCredentials] =
    useState<WmClientCredentials | null>(null);
  const { close } = useDrawerContext();

  const createClient = useCreateWmClient();
  const updateClient = useUpdateWmClient();
  const { data: warehouses } = useWmWarehouses();

  const submitting = createClient.isPending || updateClient.isPending;

  /** Focus-commodity options sourced from the manager's assigned warehouses. */
  const commodityOptions = useMemo(() => {
    const map = new Map<string, string>();
    (warehouses ?? []).forEach((w) =>
      warehouseCommodities(w).forEach((c) => {
        const id = c.id ?? c.commodityId;
        const label = c.name ?? c.commodity ?? id;
        if (id && !map.has(id)) map.set(id, label as string);
      })
    );
    return Array.from(map, ([value, label]) => ({ value, label }));
  }, [warehouses]);

  const steps = [
    { number: 1, title: "Personal Information" },
    { number: 2, title: "Contact information" },
    { number: 3, title: "Bank details" },
    { number: 4, title: "Account Linking" },
  ];

  const validateStep = (step: Step): string | null => {
    if (step === 1) {
      if (!trimmed(formData.firstName)) return "First name is required";
      if (!trimmed(formData.lastName)) return "Last name is required";
    }
    if (step === 2) {
      const email = trimmed(formData.email);
      if (!email) return "Email address is required";
      if (!EMAIL_RE.test(email)) return "Enter a valid email address";
      if (!trimmed(formData.phoneNumber)) return "Phone number is required";
    }
    return null;
  };

  const handleNext = () => {
    const err = validateStep(currentStep);
    if (err) {
      toast.error(err);
      return;
    }
    if (currentStep < 4) setCurrentStep((currentStep + 1) as Step);
  };

  const handleBack = () => {
    if (currentStep > 1) setCurrentStep((currentStep - 1) as Step);
  };

  const handleSubmit = () => {
    for (const s of [1, 2] as Step[]) {
      const err = validateStep(s);
      if (err) {
        toast.error(err);
        setCurrentStep(s);
        return;
      }
    }

    if (isEdit && initialClient) {
      updateClient.mutate(
        { id: wmClientId(initialClient), payload: toUpdatePayload(formData) },
        { onSuccess: () => close() }
      );
      return;
    }

    createClient.mutate(toCreatePayload(formData), {
      onSuccess: (res) => {
        const creds = extractWmClientCredentials(res.responseData);
        if (creds) {
          setCredentials(creds);
        } else {
          close();
        }
      },
    });
  };

  const stepDesc: Record<number, string> = {
    1: "Depositor basics",
    2: "Reach & address",
    3: "Payout account",
    4: "Issue access",
  };

  return (
    <div className="flex flex-col h-full bg-white">
      {/* Header band */}
      <div className="relative overflow-hidden px-6 pt-6 pb-5 border-b border-gray-100">
        <div
          aria-hidden
          className="pointer-events-none absolute -top-16 -right-10 w-56 h-56 rounded-full bg-gradient-to-br from-[#7a4cff]/15 via-[#3850d9]/10 to-transparent blur-3xl"
        />
        <div className="relative flex items-center gap-2 mb-4 text-xs font-medium text-[#98A2B3]">
          <span>Dashboard</span>
          <span className="text-[#D0D5DD]">/</span>
          <span className="text-[#5925DC] font-semibold">
            {isEdit ? "Update client" : "Register new client"}
          </span>
        </div>

        <div className="relative flex items-center gap-3">
          <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-br from-[#3850d9] to-[#7a4cff] shadow-[0_10px_22px_-10px_rgba(56,80,217,0.7)] ring-1 ring-inset ring-white/30">
            <ProfileAdd size={22} color="#fff" variant="Bold" />
          </span>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-xl font-bold tracking-tight text-[#101828]">
              {isEdit ? "Update client" : "Register new client"}
            </h2>
            <p className="text-sm text-[#667085]">
              {isEdit
                ? "Edit this client's profile details"
                : "Add depositor details to create a client profile and issue their warehouse ID"}
            </p>
          </div>
        </div>
      </div>

      {/* Stepper */}
      <div className="flex items-stretch px-6 py-5 bg-[#FBFAFF] border-b border-gray-100">
        {steps.map((step, index) => {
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
                    <svg
                      width="15"
                      height="15"
                      viewBox="0 0 16 16"
                      fill="none"
                    >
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
                    {stepDesc[step.number]}
                  </span>
                </div>
              </div>
              {index < steps.length - 1 && (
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

      <div className="flex-1 overflow-auto px-6 py-6">
        {currentStep === 1 && (
          <Step1PersonalInformation
            formData={formData}
            onFormDataChange={setFormData}
            commodityOptions={commodityOptions}
          />
        )}
        {currentStep === 2 && (
          <Step2ContactInformation
            formData={formData}
            onFormDataChange={setFormData}
          />
        )}
        {currentStep === 3 && (
          <Step3BankDetails
            formData={formData}
            onFormDataChange={setFormData}
          />
        )}
        {currentStep === 4 && (
          <Step4AccountLinking
            formData={formData}
            onFormDataChange={setFormData}
          />
        )}
      </div>

      <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-gray-100 bg-white">
        <Button
          variant="default"
          onClick={currentStep === 1 ? close : handleBack}
          disabled={submitting}
          classNames={{
            root: "!rounded-lg !border-[#D0D5DD] !text-[#344054] hover:!bg-gray-50 !h-11 !px-6",
          }}
        >
          {currentStep === 1 ? "Cancel" : "Back"}
        </Button>
        <div className="flex items-center gap-3">
          <span className="hidden sm:block text-xs font-medium text-[#98A2B3]">
            Step {currentStep} of {steps.length}
          </span>
          <Button
            onClick={currentStep === 4 ? handleSubmit : handleNext}
            loading={submitting}
            classNames={{
              root: "!bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !rounded-lg !h-11 !px-6 !shadow-[0_8px_20px_-8px_rgba(74,58,255,0.6)] !border-0",
            }}
          >
            {currentStep === 4
              ? isEdit
                ? "Save changes"
                : "Save & Register"
              : "Continue"}
          </Button>
        </div>
      </div>

      <ClientCredentialsModal
        opened={Boolean(credentials)}
        clientName={wmClientFullName(toCreatePayload(formData) as WmClient)}
        credentials={credentials}
        onClose={() => {
          setCredentials(null);
          close();
        }}
      />
    </div>
  );
};
