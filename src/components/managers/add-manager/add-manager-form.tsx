"use client";

import { useEffect, useMemo, useState } from "react";
import clsx from "clsx";
import { ArrowLeft2, ArrowRight2, TickCircle } from "iconsax-reactjs";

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
import { FormDrawer } from "../../financier-management/parts";
import { Button } from "../../ui/mantine/button";
import { useDrawerDirty } from "../../providers/drawer-provider";
import { gray } from "../../ui/tokens";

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
    label: "Personal information",
    hint: "Identity and contact",
  },
  {
    number: 2,
    label: "Account setup",
    hint: "Permissions and warehouses",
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
  // Typed but not saved: a stray click outside or Esc asks first.
  const [edited, setEdited] = useState(false);
  const askClose = useDrawerDirty(edited) ?? onClose;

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
        personalInfo: {
          ...payload.personalInfo,
          // Sent even when empty so removing the photo clears it.
          profilePhotoUrl: personalInfo.profilePhotoUrl.trim(),
        },
        accountSetup: payload.accountSetup,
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
    <FormDrawer
      title={isEdit ? "Edit warehouse manager" : "Add warehouse manager"}
      description={
        isEdit
          ? "Update this manager's profile and permissions."
          : "Register a new manager. Their login email is generated automatically, and we email them a link to set their password."
      }
      onClose={() => askClose?.()}
      closeDisabled={isSubmitting}
      footer={
        <div className="flex w-full items-center justify-between gap-3">
          <span className="text-sm text-gray-500 tabular-nums">
            Step {currentStep} of {STEPS.length}
          </span>
          <div className="flex items-center gap-2">
            {currentStep === 1 ? (
              <Button
                variant="default"
                onClick={askClose}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
            ) : (
              <Button
                variant="default"
                onClick={() => setCurrentStep(1)}
                disabled={isSubmitting}
                leftSection={<ArrowLeft2 size={14} color={gray[600]} />}
              >
                Back
              </Button>
            )}
            {currentStep === 1 ? (
              <Button
                variant="primary"
                onClick={handleNext}
                rightSection={<ArrowRight2 size={14} color="#fff" />}
              >
                Continue
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={handleSubmit}
                loading={isSubmitting}
              >
                {isEdit ? "Save changes" : "Create manager"}
              </Button>
            )}
          </div>
        </div>
      }
    >
      <ol className="grid grid-cols-2 gap-2" aria-label="Steps">
        {STEPS.map((step) => {
          const isActive = currentStep === step.number;
          const isDone = stepDoneState[step.number];
          return (
            <li key={step.number}>
              <button
                type="button"
                onClick={() => handleStepClick(step.number)}
                disabled={isSubmitting}
                aria-current={isActive ? "step" : undefined}
                className={clsx(
                  "flex w-full items-start gap-3 border-t-2 pt-3 text-left transition-colors disabled:cursor-not-allowed",
                  isActive || isDone ? "border-brand-600" : "border-gray-200"
                )}
              >
                <span
                  className={clsx(
                    "inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-medium",
                    isActive
                      ? "bg-brand-600 text-white"
                      : isDone
                        ? "bg-brand-50 text-brand-700"
                        : "bg-gray-100 text-gray-500"
                  )}
                >
                  {isDone ? (
                    <TickCircle size={14} color="currentColor" variant="Bold" />
                  ) : (
                    step.number
                  )}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span
                    className={clsx(
                      "text-sm font-medium",
                      isActive ? "text-gray-900" : "text-gray-600"
                    )}
                  >
                    {step.label}
                  </span>
                  <span className="hidden text-xs text-gray-500 sm:block">
                    {step.hint}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      {currentStep === 1 && (
        <PersonalInformationStep
          formData={personalInfo}
          errors={personalErrors}
          onFormDataChange={(d) => {
            setPersonalInfo(d);
            setEdited(true);
            if (Object.keys(personalErrors).length) setPersonalErrors({});
          }}
          isEdit={isEdit}
        />
      )}

      {currentStep === 2 && (
        <AccountSetupStep
          formData={accountSetup}
          onFormDataChange={(d) => {
            setAccountSetup(d);
            setEdited(true);
          }}
          isEdit={isEdit}
        />
      )}
    </FormDrawer>
  );
};
