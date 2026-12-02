"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PinInput } from "@mantine/core";
import Link from "next/link";
import { useForm } from "@mantine/form";
import { AxiosError } from "axios";
import {
  ArrowLeft,
  ArrowRight,
  Building,
  InfoCircle,
  Key,
  Lock1,
  PasswordCheck,
  ShieldTick,
  TickCircle,
  UserTick,
  Warning2,
} from "iconsax-reactjs";

import { Button } from "../../ui/mantine/button";
import { PasswordInput } from "../../ui/mantine/password-input";
import { TextInput } from "../../ui/mantine/TextInput";
import { brand, gray, semantic } from "../../ui/tokens";
import { Notice } from "../../shared/collateral-ui";
import { PersonAvatar } from "../../shared/person-avatar";
import { authRoutes } from "../../../api";
import {
  WarehouseChangePasswordResponse,
  WarehouseLoginManager,
  WarehouseLoginResponse,
  WarehouseLoginWarehouseRef,
  WarehouseSelectManagerResponse,
} from "../../../api/types/auth";
import { useAuth } from "../../../contexts/auth-context";
import {
  errorCode,
  notifyError,
  notifySuccess,
  resolveErrorMessage,
} from "../../../lib/notifications";
import { API_ERR } from "../../../api/types/common";
import { SEC_ERR } from "../../../api/types/security";
import { messageForCode, titleForCode } from "../../../lib/error-copy";
import { extractSecurityError } from "../../../lib/security-error";
import {
  PASSWORD_RULE_PARTS,
  passwordRuleError,
} from "../../../lib/password-rule";
import { postLoginPath } from "../../../lib/session";
import { useMutation } from "@tanstack/react-query";

type Stage = "credential" | "change-password" | "select-manager";

interface StagedSession {
  warehouse: WarehouseLoginWarehouseRef;
  managers: WarehouseLoginManager[];
  selectToken: string;
}

/** The step tokens expire after 10 minutes, and select-manager refuses a
 *  manager who has left the roster. Both come back as 401. */
const isUnauthorized = (err: unknown) =>
  err instanceof AxiosError && err.response?.status === 401;

/** The desk refuses every step while the organisation is suspended. */
const SUSPENDED_COPY =
  messageForCode(API_ERR.TENANT_SUSPENDED) ??
  "Your organisation's access to SecureStore is suspended.";

/** What to say for a refused PIN. The desk can't set a PIN, so PIN_NOT_SET
 *  points the manager at their own account. */
const pinErrorCopy = (err: unknown): string => {
  const sec = extractSecurityError(err);
  if (sec?.code === SEC_ERR.PIN_NOT_SET) {
    return "You haven't set a PIN yet. Sign in with your own account, set one in Settings, then come back to the desk.";
  }
  return (
    messageForCode(sec?.code, sec ?? {}) ?? resolveErrorMessage(err)
  );
};

/**
 * 3-stage warehouse-mediated sign-in. The stage transitions are driven by
 * server responses, not navigation — abandoning the page resets the flow
 * (the changeToken / selectToken aren't persisted), which is the
 * intended security property.
 */
export const WarehouseSignIn = () => {
  const router = useRouter();
  const { setSession } = useAuth();

  const [stage, setStage] = useState<Stage>("credential");
  const [changeToken, setChangeToken] = useState<string | null>(null);
  const [staged, setStaged] = useState<StagedSession | null>(null);
  const [warehouse, setWarehouse] =
    useState<WarehouseLoginWarehouseRef | null>(null);
  // Set once this visit rotates the password, so later copy can point the
  // desk at the new one.
  const [passwordChanged, setPasswordChanged] = useState(false);
  // Why the flow came back to step 1, shown above the credential form.
  const [restartReason, setRestartReason] = useState<string | null>(null);
  // The organisation is suspended: every desk step refuses (TENANT_SUSPENDED).
  const [suspended, setSuspended] = useState(false);

  // Step 3: the manager who picked themselves, and their own PIN.
  const [picked, setPicked] = useState<WarehouseLoginManager | null>(null);
  const [pin, setPin] = useState("");
  const [pinMessage, setPinMessage] = useState<string | null>(null);
  // Five wrong PINs lock a manager's PIN for 15 minutes (PIN_LOCKED).
  const [lockedUntil, setLockedUntil] = useState<Record<string, number>>({});

  /* ── Step 1: warehouse credential check ─────────────────────────────── */
  const credentialForm = useForm({
    initialValues: { email: "", password: "" },
    validate: {
      email: (v) =>
        /^\S+@\S+\.\S+$/.test(v) ? null : "Enter the warehouse email",
      password: (v) => (v.length > 0 ? null : "Enter the shared password"),
    },
  });

  const loginMutation = useMutation({
    mutationFn: async (vals: { email: string; password: string }) => {
      const { data } = await authRoutes.warehouseLogin(vals);
      return data.responseData;
    },
    onSuccess: (res: WarehouseLoginResponse) => {
      setRestartReason(null);
      setWarehouse(res.warehouse);
      if (res.mustChangePassword) {
        setChangeToken(res.changeToken);
        setStage("change-password");
      } else {
        setStaged({
          warehouse: res.warehouse,
          managers: res.managers,
          selectToken: res.selectToken,
        });
        setStage("select-manager");
      }
    },
    onError: (err) => {
      if (errorCode(err) === API_ERR.TENANT_SUSPENDED) {
        setSuspended(true);
        return;
      }
      // A wrong email or password is a 401 with no code.
      if (isUnauthorized(err)) {
        credentialForm.setFieldError(
          "password",
          "That email and password don't match a warehouse. Check them and try again."
        );
        return;
      }
      notifyError(err, "Warehouse sign-in failed");
    },
  });

  /* ── Step 1b: forced password rotation ──────────────────────────────── */
  const changePasswordForm = useForm({
    initialValues: { newPassword: "", confirmPassword: "" },
    validate: {
      // The same rule as every new password (src/lib/password-rule).
      newPassword: passwordRuleError,
      confirmPassword: (v, values) =>
        v === values.newPassword ? null : "Passwords don't match",
    },
  });

  /** Back to step 1 with the email kept, e.g. after a step token expires. */
  const backToCredentials = (reason: string) => {
    setStage("credential");
    setChangeToken(null);
    setStaged(null);
    setPicked(null);
    setPin("");
    setPinMessage(null);
    setRestartReason(reason);
    credentialForm.setFieldValue("password", "");
    changePasswordForm.reset();
  };

  const changePasswordMutation = useMutation({
    mutationFn: async (vals: { newPassword: string }) => {
      if (!changeToken) throw new Error("Missing change token");
      const { data } = await authRoutes.warehouseChangePassword({
        changeToken,
        newPassword: vals.newPassword,
      });
      return data.responseData;
    },
    onSuccess: (res: WarehouseChangePasswordResponse) => {
      setPasswordChanged(true);
      setStaged({
        warehouse: res.warehouse,
        managers: res.managers,
        selectToken: res.selectToken,
      });
      setChangeToken(null);
      setStage("select-manager");
    },
    onError: (err) => {
      if (errorCode(err) === API_ERR.TENANT_SUSPENDED) {
        setSuspended(true);
        return;
      }
      // The change token works once: a second use is a 401 too.
      if (isUnauthorized(err)) {
        backToCredentials(
          "The password step timed out. Sign in with the current warehouse password to try again."
        );
        return;
      }
      if (err instanceof AxiosError && err.response?.status === 400) {
        changePasswordForm.setFieldError(
          "newPassword",
          resolveErrorMessage(err)
        );
        return;
      }
      notifyError(err, "Couldn't update the warehouse password");
    },
  });

  /* ── Step 2: pick the human ─────────────────────────────────────────── */
  const selectManagerMutation = useMutation({
    mutationFn: async (vals: { managerId: string; pin: string }) => {
      if (!staged) throw new Error("Missing select token");
      const { data } = await authRoutes.warehouseSelectManager({
        selectToken: staged.selectToken,
        managerId: vals.managerId,
        pin: vals.pin,
      });
      return data.responseData;
    },
    onSuccess: (res: WarehouseSelectManagerResponse) => {
      setSession({
        user: {
          ...res.user,
          idleTimeoutSeconds: res.session?.idleTimeoutSeconds,
        },
        token: res.access_token,
      });
      notifySuccess("Welcome to the warehouse desk.", "Signed in");
      router.push(postLoginPath());
    },
    onError: (err, vals) => {
      if (isUnauthorized(err)) {
        backToCredentials(
          `The sign-in timed out, or that manager is no longer assigned to this warehouse. Sign in with the ${
            passwordChanged ? "new " : ""
          }warehouse password to load the current list.`
        );
        return;
      }
      if (errorCode(err) === API_ERR.TENANT_SUSPENDED) {
        setSuspended(true);
        return;
      }
      const sec = extractSecurityError(err);
      if (sec) {
        if (sec.code === SEC_ERR.PIN_LOCKED) {
          const seconds = sec.retryAfterSeconds ?? 15 * 60;
          setLockedUntil((prev) => ({
            ...prev,
            [vals.managerId]: Date.now() + seconds * 1000,
          }));
        }
        setPin("");
        setPinMessage(pinErrorCopy(err));
        return;
      }
      notifyError(err, "Couldn't sign in as that manager");
    },
  });

  const pickManager = (manager: WarehouseLoginManager) => {
    setPicked(manager);
    setPin("");
    setPinMessage(null);
  };

  const submitPin = () => {
    if (!picked || pin.length !== 4) return;
    setPinMessage(null);
    selectManagerMutation.mutate({ managerId: picked.id, pin });
  };

  const isBusy =
    loginMutation.isPending ||
    changePasswordMutation.isPending ||
    selectManagerMutation.isPending;

  const restart = () => {
    setStage("credential");
    setChangeToken(null);
    setStaged(null);
    setWarehouse(null);
    setRestartReason(null);
    setSuspended(false);
    setPicked(null);
    setPin("");
    setPinMessage(null);
    credentialForm.reset();
    changePasswordForm.reset();
  };

  const newPassword = changePasswordForm.values.newPassword;

  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-8">
      <div className="flex flex-col gap-2">
        <p className="text-sm font-medium text-brand-700">Warehouse desk</p>
        <h1 className="text-2xl font-semibold tracking-tight text-gray-900">
          {stage === "credential" && "Sign in with the warehouse credential"}
          {stage === "change-password" &&
            `Set a new password for ${warehouse?.name ?? "this warehouse"}`}
          {stage === "select-manager" &&
            !picked &&
            `Who's signing in at ${
              warehouse?.name ?? staged?.warehouse?.name ?? "this warehouse"
            }?`}
          {stage === "select-manager" && picked && "Enter your PIN"}
        </h1>
        <p className="text-sm text-gray-500">
          {stage === "credential" &&
            "Enter the shared email and password your tenant admin issued for this warehouse."}
          {stage === "change-password" &&
            "This warehouse needs a new password before anyone can sign in. Every manager at this site will use it."}
          {stage === "select-manager" &&
            !picked &&
            "The session is attributed to you personally. Every approval and dispatch is logged against your own account."}
          {stage === "select-manager" &&
            picked &&
            "Your own transaction PIN, the one you set in Settings. It confirms it's really you before the desk signs you in."}
        </p>
      </div>

      {/* Stepper */}
      <Stepper stage={stage} picked={Boolean(picked)} />

      {/* Every desk step refuses while the organisation is suspended. */}
      {suspended && (
        <div className="flex flex-col gap-4">
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-danger-200 bg-danger-50 px-3.5 py-3 text-sm text-danger-700"
          >
            <Warning2
              size={18}
              color={semantic.danger[700]}
              variant="Bold"
              className="mt-px shrink-0"
            />
            <div className="flex flex-col gap-0.5">
              <span className="font-medium">
                {titleForCode(API_ERR.TENANT_SUSPENDED)}
              </span>
              <span>{SUSPENDED_COPY}</span>
            </div>
          </div>
          <Button
            variant="default"
            size="lg"
            fullWidth
            leftSection={<ArrowLeft size={14} color={gray[700]} />}
            onClick={restart}
          >
            Start over
          </Button>
        </div>
      )}

      {/* Stage body */}
      {!suspended && stage === "credential" && (
        <form
          onSubmit={credentialForm.onSubmit((vals) =>
            loginMutation.mutate(vals)
          )}
          className="flex flex-col gap-4"
        >
          {restartReason && (
            <Notice
              tone="warning"
              icon={
                <InfoCircle
                  size={16}
                  color={semantic.warning[700]}
                  variant="Bold"
                />
              }
              title="Sign in again"
            >
              {restartReason}
            </Notice>
          )}

          <TextInput
            label="Warehouse email"
            placeholder="wh-funtua@securestore.com"
            {...credentialForm.getInputProps("email")}
          />

          <PasswordInput
            label="Shared password"
            placeholder="The password your TA shared"
            {...credentialForm.getInputProps("password")}
          />

          <Button
            variant="primary"
            size="lg"
            fullWidth
            type="submit"
            loading={loginMutation.isPending}
          >
            Continue
          </Button>

          <p className="text-center text-sm text-gray-500">
            Signing in personally instead?{" "}
            <Link
              href="/sign-in"
              className="font-medium text-brand-700 hover:underline"
            >
              Use the standard sign-in
            </Link>
          </p>
        </form>
      )}

      {!suspended && stage === "change-password" && (
        <form
          onSubmit={changePasswordForm.onSubmit((vals) =>
            changePasswordMutation.mutate({ newPassword: vals.newPassword })
          )}
          className="flex flex-col gap-4"
          noValidate
        >
          <PasswordInput
            label="New shared password"
            placeholder="Enter a new password"
            autoComplete="new-password"
            autoFocus
            {...changePasswordForm.getInputProps("newPassword")}
          />
          <ul
            aria-label="Password requirements"
            className="-mt-1 grid grid-cols-1 gap-1.5 sm:grid-cols-2"
          >
            {PASSWORD_RULE_PARTS.map((r) => {
              const ok = r.test(newPassword);
              return (
                <li
                  key={r.label}
                  className={`flex items-center gap-1.5 text-xs ${ok ? "text-success-700" : "text-gray-500"}`}
                >
                  <TickCircle
                    size={14}
                    color={ok ? semantic.success[500] : gray[300]}
                    variant={ok ? "Bold" : "Linear"}
                  />
                  {r.label}
                </li>
              );
            })}
          </ul>

          <PasswordInput
            label="Confirm new password"
            placeholder="Type it again"
            autoComplete="new-password"
            {...changePasswordForm.getInputProps("confirmPassword")}
          />

          <div className="flex items-start gap-2.5 rounded-lg border border-warning-200 bg-warning-50 p-3">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-white text-warning-700 flex-shrink-0">
              <Key size={14} color="currentColor" variant="Bold" />
            </span>
            <p className="text-xs text-warning-900 leading-relaxed">
              The new password replaces the shared one immediately — share it
              with every WM at this warehouse through a secure channel.
            </p>
          </div>

          <div className="flex gap-2">
            <Button
              variant="default"
              size="lg"
              type="button"
              disabled={isBusy}
              onClick={restart}
              className="flex-1"
            >
              Start over
            </Button>
            <Button
              className="flex-[2]"
              variant="primary"
              size="lg"
              type="submit"
              loading={changePasswordMutation.isPending}
            >
              Save password and continue
            </Button>
          </div>
        </form>
      )}

      {!suspended && stage === "select-manager" && staged && picked && (
        <PinStep
          manager={picked}
          pin={pin}
          onPinChange={(v) => {
            setPin(v);
            // Only typing clears the message; the field is also emptied
            // after a refusal, which must leave it showing.
            if (pinMessage && v.length > 0) setPinMessage(null);
          }}
          message={pinMessage}
          lockedUntil={lockedUntil[picked.id] ?? null}
          isPending={selectManagerMutation.isPending}
          onSubmit={submitPin}
          onBack={() => {
            setPicked(null);
            setPin("");
            setPinMessage(null);
          }}
        />
      )}

      {!suspended && stage === "select-manager" && staged && !picked && (
        <div className="flex flex-col gap-4">
          {passwordChanged && (
            <Notice
              tone="success"
              icon={
                <TickCircle
                  size={16}
                  color={semantic.success[500]}
                  variant="Bold"
                />
              }
              title="New warehouse password saved"
            >
              Use it from now on at this warehouse, and share it with every
              manager here through a secure channel.
            </Notice>
          )}
          <ManagerPicker
            managers={staged.managers}
            onPick={pickManager}
            onRestart={restart}
            disabled={isBusy}
          />
        </div>
      )}
    </div>
  );
};

/* ── Sub-components ─────────────────────────────────────────────────────── */

const Stepper = ({ stage, picked }: { stage: Stage; picked: boolean }) => {
  const steps: {
    id: Stage | "change-password-optional" | "pin";
    label: string;
    Icon: typeof Building;
  }[] = [
    { id: "credential", label: "Credential", Icon: Building },
    { id: "change-password-optional", label: "Password", Icon: Key },
    { id: "select-manager", label: "Pick yourself", Icon: UserTick },
    { id: "pin", label: "Your PIN", Icon: PasswordCheck },
  ];

  const stageIndex = (() => {
    if (stage === "credential") return 0;
    if (stage === "change-password") return 1;
    return picked ? 3 : 2;
  })();

  return (
    <ol className="flex flex-wrap items-center gap-2 text-xs">
      {steps.map((s, idx) => {
        const isActive = idx === stageIndex;
        const isDone = idx < stageIndex;
        return (
          <li key={s.id} className="flex items-center gap-2">
            <span
              className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-semibold ${
                isActive
                  ? "bg-brand-600 text-white"
                  : isDone
                    ? "bg-brand-100 text-brand-800"
                    : "bg-gray-100 text-gray-500"
              }`}
            >
              {idx + 1}
            </span>
            <span
              className={
                isActive ? "font-medium text-gray-900" : "text-gray-500"
              }
            >
              {s.label}
            </span>
            {idx < steps.length - 1 && (
              <span aria-hidden className="mx-1 h-px w-6 bg-gray-200" />
            )}
          </li>
        );
      })}
    </ol>
  );
};

const ManagerPicker = ({
  managers,
  onPick,
  onRestart,
  disabled,
}: {
  managers: WarehouseLoginManager[];
  onPick: (manager: WarehouseLoginManager) => void;
  onRestart: () => void;
  disabled: boolean;
}) => {
  // The list holds only ACTIVE managers on the roster, so it can be empty.
  if (managers.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-gray-200 bg-gray-50 p-6 text-center flex flex-col gap-3">
        <ShieldTick size={28} color="#4f5853" variant="Bold" className="mx-auto" />
        <p className="text-sm font-semibold text-gray-900">
          No active managers are assigned to this warehouse
        </p>
        <p className="text-xs text-gray-500">
          Ask your tenant admin to assign you, then sign in here again.
        </p>
        <Button
          variant="default"
          size="md"
          type="button"
          leftSection={<ArrowLeft size={14} color="#39413c" />}
          onClick={onRestart}
        >
          Start over
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {managers.map((m) => {
          return (
            <button
              key={m.id}
              type="button"
              disabled={disabled}
              onClick={() => onPick(m)}
              className="group flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3 text-left hover:border-brand-500/40 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {/* Initials only: photos need a signed-in session, and the
                  desk isn't signed in yet. */}
              <PersonAvatar
                name={m.name}
                size={42}
                className="ring-2 ring-white"
              />
              <div className="flex-1 min-w-0 flex flex-col">
                <span className="text-sm font-semibold text-gray-900 truncate">
                  {m.name}
                </span>
                {m.managerCode && (
                  <span className="text-[11px] font-mono tracking-wider text-brand-700 font-semibold">
                    {m.managerCode}
                  </span>
                )}
              </div>
              <ArrowRight
                size={16}
                color="#9ca59f"
                className="group-hover:text-brand-600 transition-colors"
              />
            </button>
          );
        })}
      </div>
      <Button
        variant="default"
        size="md"
        type="button"
        leftSection={<ArrowLeft size={14} color="#39413c" />}
        onClick={onRestart}
        disabled={disabled}
      >
        Not your warehouse? Start over
      </Button>
    </div>
  );
};

/** Re-render on a timer while `active`, for a live countdown. */
const useNow = (active: boolean, everyMs = 15_000) => {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), everyMs);
    return () => window.clearInterval(t);
  }, [active, everyMs]);
  return now;
};

const PinStep = ({
  manager,
  pin,
  onPinChange,
  message,
  lockedUntil,
  isPending,
  onSubmit,
  onBack,
}: {
  manager: WarehouseLoginManager;
  pin: string;
  onPinChange: (pin: string) => void;
  message: string | null;
  lockedUntil: number | null;
  isPending: boolean;
  onSubmit: () => void;
  onBack: () => void;
}) => {
  const now = useNow(Boolean(lockedUntil));
  const lockedMs = lockedUntil ? lockedUntil - now : 0;
  const locked = lockedMs > 0;
  const lockedMinutes = Math.max(1, Math.ceil(lockedMs / 60_000));

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        if (!locked) onSubmit();
      }}
    >
      <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-3">
        <PersonAvatar name={manager.name} size={42} className="ring-2 ring-white" />
        <div className="flex min-w-0 flex-1 flex-col">
          <span className="truncate text-sm font-semibold text-gray-900">
            {manager.name}
          </span>
          {manager.managerCode && (
            <span className="font-mono text-[11px] font-semibold tracking-wider text-brand-700">
              {manager.managerCode}
            </span>
          )}
        </div>
        <Button
          variant="subtle"
          size="xs"
          type="button"
          onClick={onBack}
          disabled={isPending}
        >
          Not you?
        </Button>
      </div>

      <div className="flex flex-col items-center gap-3 rounded-xl border border-gray-200 bg-gray-50 px-4 py-6">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-brand-50">
          <Lock1 size={20} color={brand[700]} variant="Bold" />
        </span>
        <PinInput
          length={4}
          type="number"
          mask
          size="lg"
          autoFocus
          oneTimeCode={false}
          aria-label="Your PIN"
          value={pin}
          onChange={onPinChange}
          onComplete={() => {
            if (!locked && !isPending) onSubmit();
          }}
          disabled={locked || isPending}
          error={Boolean(message) && !locked}
        />
        <span className="text-xs text-gray-500">4 digits</span>
      </div>

      {locked ? (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-lg border border-warning-200 bg-warning-50 px-3.5 py-3 text-sm text-warning-800"
        >
          <Lock1
            size={18}
            color={semantic.warning[700]}
            variant="Bold"
            className="mt-px shrink-0"
          />
          <span>
            Too many wrong PINs, so this PIN is locked. Try again in{" "}
            {lockedMinutes} minute{lockedMinutes === 1 ? "" : "s"}, or pick
            someone else.
          </span>
        </div>
      ) : (
        message && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-lg border border-danger-200 bg-danger-50 px-3.5 py-3 text-sm text-danger-700"
          >
            <Warning2
              size={18}
              color={semantic.danger[700]}
              variant="Bold"
              className="mt-px shrink-0"
            />
            <span>{message}</span>
          </div>
        )
      )}

      <div className="flex gap-2">
        <Button
          variant="default"
          size="lg"
          type="button"
          className="flex-1"
          leftSection={<ArrowLeft size={14} color={gray[700]} />}
          onClick={onBack}
          disabled={isPending}
        >
          Back
        </Button>
        <Button
          variant="primary"
          size="lg"
          type="submit"
          className="flex-[2]"
          loading={isPending}
          disabled={locked || pin.length !== 4}
        >
          Sign in
        </Button>
      </div>
    </form>
  );
};
