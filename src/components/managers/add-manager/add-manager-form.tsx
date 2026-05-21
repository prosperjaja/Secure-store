"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CloseCircle,
  Edit2,
  TickCircle,
  UserAdd,
} from "iconsax-reactjs";

import {
  CreateManagerPayload,
  Manager,
  ManagerCredentials,
  ManagerGender,
  UpdateManagerPayload,
  managerAssignedWarehouses,
} from "../../../api/types/managers";
import {
  useCreateManager,
  extractCredentials,
} from "../../../hooks/managers/use-create-manager";
import { useUpdateManager } from "../../../hooks/managers/use-update-manager";

import {
  AccountSetupStep,
  AccountSetupFormData,
} from "./account-setup-step";
import {
  PersonalInformationStep,
  PersonalInfoErrors,
  PersonalInfoFormData,
} from "./personal-information-step";

type AddManagerFormProps = {
  onClose?: () => void;
  /** Called with credentials when the manager is created. */
  onCreated?: (
    manager: Manager | undefined,
    creds: ManagerCredentials | null
  ) => void;
  /** Called when an existing manager has been updated. */
  onUpdated?: (manager: Manager) => void;
  /** Pre-fill in edit mode. */
  initialManager?: Manager | null;
};

const blankPersonal: PersonalInfoFormData = {
  firstName: "",
  middleName: "",
  lastName: "",
  gender: "",
  dateOfBirth: null,
  residentialAddress: "",
  phoneNumber: "",
  contactEmail: "",
  employmentDate: null,
  profilePhotoUrl: "",
};

const blankAccount: AccountSetupFormData = {
  permissions: {
    manageClients: true,
    manageReceipts: true,
    viewReports: true,
    approveDeposit: false,
  },
  notificationPrefs: {
    email: true,
    sms: false,
    inApp: true,
  },
  warehouseIds: [],
};

const formatDate = (d: Date | null): string | undefined => {
  if (!d) return undefined;
  const year = d.getFullYear();
  const month = `${d.getMonth() + 1}`.padStart(2, "0");
  const day = `${d.getDate()}`.padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const parseDate = (s?: string | null): Date | null => {
  if (!s) return null;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? null : d;
};

const validateEmail = (email: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

type StepNumber = 1 | 2;

const STEPS: { number: StepNumber; label: string; hint: string }[] = [
  {
    number: 1,
    label: "Personal Information",
    hint: "Identity & contact",
  },
  {
    number: 2,
    label: "Account Setup",
    hint: "Permissions & warehouses",
  },
];

export const AddManagerForm = ({
  onClose,
  onCreated,
  onUpdated,
  initialManager,
}: AddManagerFormProps) => {
  const isEdit = Boolean(initialManager);

  const [currentStep, setCurrentStep] = useState<StepNumber>(1);
  const [personalInfo, setPersonalInfo] =
    useState<PersonalInfoFormData>(blankPersonal);
  const [accountSetup, setAccountSetup] =
    useState<AccountSetupFormData>(blankAccount);
  const [personalErrors, setPersonalErrors] = useState<PersonalInfoErrors>({});

  const createManager = useCreateManager();
  const updateManager = useUpdateManager();
  const isSubmitting = createManager.isPending || updateManager.isPending;

  useEffect(() => {
    if (!initialManager) return;
    setPersonalInfo({
      firstName: initialManager.firstName ?? "",
      middleName: initialManager.middleName ?? "",
      lastName: initialManager.lastName ?? "",
      gender: (initialManager.gender ?? "") as ManagerGender | "",
      dateOfBirth: parseDate(initialManager.dateOfBirth),
      residentialAddress: initialManager.residentialAddress ?? "",
      phoneNumber: initialManager.phoneNumber ?? "",
      contactEmail: initialManager.contactEmail ?? "",
      employmentDate: parseDate(initialManager.employmentDate),
      profilePhotoUrl: initialManager.profilePhotoUrl ?? "",
    });
    const perms =
      initialManager.accountSetup?.permissions ?? initialManager.permissions;
    const prefs =
      initialManager.accountSetup?.notificationPrefs ??
      initialManager.notificationPrefs;
    setAccountSetup({
      permissions: {
        manageClients: perms?.manageClients ?? false,
        manageReceipts: perms?.manageReceipts ?? false,
        viewReports: perms?.viewReports ?? false,
        approveDeposit: perms?.approveDeposit ?? false,
      },
      notificationPrefs: {
        email: prefs?.email ?? false,
        sms: prefs?.sms ?? false,
        inApp: prefs?.inApp ?? false,
      },
      warehouseIds: managerAssignedWarehouses(initialManager).map((w) => w.id),
    });
  }, [initialManager]);

  const stepDoneState = useMemo(
    () => ({ 1: currentStep > 1, 2: false }),
    [currentStep]
  );

  const validatePersonal = (): boolean => {
    const errs: PersonalInfoErrors = {};
    if (!personalInfo.firstName.trim()) errs.firstName = "Required";
    if (!personalInfo.lastName.trim()) errs.lastName = "Required";
    if (!personalInfo.phoneNumber.trim()) errs.phoneNumber = "Required";
    if (!personalInfo.contactEmail.trim()) {
      errs.contactEmail = "Required";
    } else if (!validateEmail(personalInfo.contactEmail)) {
      errs.contactEmail = "Invalid email";
    }
    setPersonalErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (!validatePersonal()) return;
    setCurrentStep(2);
  };

  const buildPayload = (): CreateManagerPayload => ({
    personalInfo: {
      firstName: personalInfo.firstName.trim(),
      lastName: personalInfo.lastName.trim(),
      ...(personalInfo.middleName.trim()
        ? { middleName: personalInfo.middleName.trim() }
        : {}),
      ...(personalInfo.gender ? { gender: personalInfo.gender } : {}),
      ...(personalInfo.dateOfBirth
        ? { dateOfBirth: formatDate(personalInfo.dateOfBirth) }
        : {}),
      ...(personalInfo.residentialAddress.trim()
        ? { residentialAddress: personalInfo.residentialAddress.trim() }
        : {}),
      phoneNumber: personalInfo.phoneNumber.trim(),
      contactEmail: personalInfo.contactEmail.trim(),
      ...(personalInfo.employmentDate
        ? { employmentDate: formatDate(personalInfo.employmentDate) }
        : {}),
      ...(personalInfo.profilePhotoUrl.trim()
        ? { profilePhotoUrl: personalInfo.profilePhotoUrl.trim() }
        : {}),
    },
    accountSetup: {
      permissions: accountSetup.permissions,
      notificationPrefs: accountSetup.notificationPrefs,
    },
    ...(accountSetup.warehouseIds.length
      ? { warehouseIds: accountSetup.warehouseIds }
      : {}),
  });

  const handleSubmit = () => {
    if (!validatePersonal()) {
      setCurrentStep(1);
      return;
    }
    const payload = buildPayload();

    if (isEdit && initialManager) {
      const updatePayload: UpdateManagerPayload = {
        personalInfo: payload.personalInfo,
        accountSetup: payload.accountSetup,
        warehouseIds: accountSetup.warehouseIds,
      };
      updateManager.mutate(
        { id: initialManager.id, payload: updatePayload },
        {
          onSuccess: (res) => {
            onUpdated?.(res.responseData);
            onClose?.();
          },
        }
      );
    } else {
      createManager.mutate(payload, {
        onSuccess: (res) => {
          const creds = extractCredentials(res.responseData);
          onCreated?.(res.responseData?.manager, creds);
        },
      });
    }
  };

  const handleStepClick = (n: StepNumber) => {
    if (isSubmitting) return;
    if (n < currentStep) {
      setCurrentStep(n);
      return;
    }
    if (n > currentStep && validatePersonal()) {
      setCurrentStep(n);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#FAFAFC]">
      {/* Gradient hero header */}
      <div
        className="relative overflow-hidden text-white px-6 py-5"
        style={{
          backgroundImage:
            "radial-gradient(at 12% 28%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
        }}
      >
        <div className="pointer-events-none absolute -top-12 -right-8 w-40 h-40 rounded-full bg-[#7a4cff]/30 blur-3xl" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        <div className="relative flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-11 h-11 rounded-xl bg-white/15 border border-white/20 backdrop-blur">
              {isEdit ? (
                <Edit2 size={20} color="#fff" variant="Bold" />
              ) : (
                <UserAdd size={20} color="#fff" variant="Bold" />
              )}
            </span>
            <div className="flex flex-col gap-0.5">
              <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2 py-0.5 rounded-full text-white/95">
                {isEdit ? "Edit profile" : "Onboarding"}
              </span>
              <h1 className="text-lg md:text-xl font-bold tracking-tight">
                {isEdit ? "Edit Warehouse Manager" : "Add Warehouse Manager"}
              </h1>
              <p className="text-xs text-white/75 max-w-md">
                {isEdit
                  ? "Update this manager's profile, permissions, or warehouse assignments."
                  : "Register a new manager. Login credentials are auto-generated and shown once on success."}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close"
            className="p-1.5 hover:bg-white/15 rounded-lg cursor-pointer transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <CloseCircle size={22} color="#fff" variant="Bold" />
          </button>
        </div>
      </div>

      <div className="flex flex-1 overflow-hidden">
        {/* Stepper sidebar */}
        <aside className="w-60 border-r border-gray-200 bg-white p-5 flex-shrink-0 hidden md:flex md:flex-col">
          <span className="text-[10px] font-bold text-[#667085] uppercase tracking-[0.14em] mb-3">
            Steps
          </span>
          <ol className="flex flex-col">
            {STEPS.map((step, idx) => {
              const isActive = currentStep === step.number;
              const isDone = stepDoneState[step.number];
              const isLast = idx === STEPS.length - 1;
              return (
                <li key={step.number} className="flex flex-col">
                  <button
                    type="button"
                    onClick={() => handleStepClick(step.number)}
                    disabled={isSubmitting}
                    className={`group flex items-start gap-3 text-left rounded-lg p-2 -mx-2 transition-colors ${
                      isActive
                        ? "bg-[#F4F3FF]"
                        : "hover:bg-[#FBFAFF] cursor-pointer"
                    } disabled:cursor-not-allowed`}
                  >
                    <div className="flex flex-col items-center flex-shrink-0">
                      <div
                        className={`flex items-center justify-center w-8 h-8 rounded-full text-sm font-bold transition-all duration-200 ring-2 ${
                          isActive
                            ? "bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] text-white ring-[#E0DDFF] shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)]"
                            : isDone
                            ? "bg-gradient-to-br from-[#10B981] to-[#059669] text-white ring-[#ABEFC6]"
                            : "bg-[#F3F4F6] text-[#98A2B3] ring-transparent"
                        }`}
                      >
                        {isDone ? (
                          <TickCircle size={14} color="#fff" variant="Bold" />
                        ) : (
                          step.number
                        )}
                      </div>
                    </div>
                    <div className="flex flex-col leading-tight pt-1">
                      <span
                        className={`text-sm font-semibold ${
                          isActive
                            ? "text-[#3850d9]"
                            : isDone
                            ? "text-[#101828]"
                            : "text-[#667085]"
                        }`}
                      >
                        {step.label}
                      </span>
                      <span className="text-[11px] text-[#667085]">
                        {step.hint}
                      </span>
                    </div>
                  </button>
                  {!isLast && (
                    <div className="ml-3.5 flex justify-start">
                      <div
                        className={`w-0.5 h-6 rounded-full transition-colors ${
                          isDone
                            ? "bg-gradient-to-b from-[#10B981] to-[#059669]"
                            : "bg-[#E5E7EB]"
                        }`}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ol>

          {/* Drawer hint footer */}
          {!isEdit && (
            <div className="mt-auto pt-4">
              <div className="rounded-lg bg-[#F4F3FF] border border-[#E0DDFF] px-3 py-2.5">
                <p className="text-[11px] text-[#3F1C99] leading-relaxed">
                  <span className="font-bold">Tip:</span> after creation,
                  the manager&apos;s login credentials are shown once. Save
                  them right away.
                </p>
              </div>
            </div>
          )}
        </aside>

        {/* Form content */}
        <div className="flex-1 overflow-y-auto bg-[#FAFAFC]">
          <div className="p-6 md:p-8 pb-32">
            {currentStep === 1 && (
              <PersonalInformationStep
                formData={personalInfo}
                errors={personalErrors}
                onFormDataChange={(d) => {
                  setPersonalInfo(d);
                  if (Object.keys(personalErrors).length)
                    setPersonalErrors({});
                }}
                isEdit={isEdit}
              />
            )}

            {currentStep === 2 && (
              <AccountSetupStep
                formData={accountSetup}
                onFormDataChange={setAccountSetup}
              />
            )}
          </div>
        </div>
      </div>

      {/* Persistent footer */}
      <div className="border-t border-gray-200 bg-white px-6 py-4 flex items-center justify-between gap-3">
        <span className="text-xs text-[#667085]">
          Step <span className="font-semibold text-[#101828]">{currentStep}</span>{" "}
          of {STEPS.length}
        </span>
        <div className="flex items-center gap-2">
          {currentStep === 1 ? (
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="inline-flex items-center px-5 py-2.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              Cancel
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setCurrentStep(1)}
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-[#344054] border border-[#D0D5DD] rounded-lg hover:bg-gray-50 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              <ArrowLeft size={14} color="#344054" />
              Back
            </button>
          )}
          {currentStep === 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] rounded-lg hover:opacity-95 cursor-pointer transition-opacity shadow-[0_6px_16px_-6px_rgba(74,58,255,0.45)]"
            >
              Continue
              <ArrowRight size={14} color="#fff" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={isSubmitting}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 text-sm font-semibold text-white bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] rounded-lg hover:opacity-95 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-opacity shadow-[0_6px_16px_-6px_rgba(74,58,255,0.45)] min-w-[180px]"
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
                : "Create manager"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
