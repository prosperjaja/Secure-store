"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight2, Refresh, Warning2 } from "iconsax-reactjs";

import {
  ManagerCredentials,
  managerAssignedWarehouses,
  managerFullName,
} from "../../api/types/managers";
import { useDrawerContext } from "../providers/drawer-provider";
import { useManager } from "../../hooks/managers/use-manager";
import { useManagerClients } from "../../hooks/managers/use-manager-clients";
import { useManagerStatusAction } from "../../hooks/managers/use-manager-status-action";
import { useResetManagerPassword } from "../../hooks/managers/use-reset-manager-password";
import { extractCredentials } from "../../hooks/managers/use-create-manager";

import { AddManagerForm } from "./add-manager/add-manager-form";
import { ConfirmActionModal } from "./confirm-action-modal";
import { ManagerClientsTable } from "./manager-clients-table";
import { ManagerCredentialsModal } from "./manager-credentials-modal";
import { ManagerDetailsHeader } from "./manager-details-header";
import { ManagerPortfolioCards } from "./manager-portfolio-cards";
import { ManagerWarehousesPanel } from "./manager-warehouses-panel";

type Props = {
  id: string;
};

type ConfirmKind = "deactivate" | "suspend" | "reset" | null;

export function ManagerDetailsPageContent({ id }: Props) {
  const router = useRouter();
  const { openDrawer, closeDrawer } = useDrawerContext();

  const manager = useManager(id);
  const [clientsPage, setClientsPage] = useState(1);
  const clients = useManagerClients(id, { page: clientsPage, limit: 10 });

  const statusAction = useManagerStatusAction();
  const resetPassword = useResetManagerPassword();

  const [confirm, setConfirm] = useState<ConfirmKind>(null);
  const [credentials, setCredentials] =
    useState<ManagerCredentials | null>(null);

  const pendingAction = useMemo(() => {
    if (statusAction.isPending) {
      return statusAction.variables?.action ?? null;
    }
    if (resetPassword.isPending) return "reset" as const;
    return null;
  }, [statusAction.isPending, statusAction.variables, resetPassword.isPending]);

  const handleEdit = () => {
    if (!manager.data) return;
    openDrawer({
      component: (
        <AddManagerForm
          initialManager={manager.data}
          onClose={closeDrawer}
          onUpdated={() => closeDrawer()}
        />
      ),
      size: "70%",
    });
  };

  const handleActivate = () => {
    statusAction.mutate({ id, action: "activate" });
  };

  const runConfirmedAction = () => {
    if (confirm === "deactivate") {
      statusAction.mutate(
        { id, action: "deactivate" },
        { onSuccess: () => setConfirm(null) }
      );
    } else if (confirm === "suspend") {
      statusAction.mutate(
        { id, action: "suspend" },
        { onSuccess: () => setConfirm(null) }
      );
    } else if (confirm === "reset") {
      resetPassword.mutate(id, {
        onSuccess: (res) => {
          const creds = extractCredentials(res.responseData);
          setConfirm(null);
          if (creds) setCredentials(creds);
        },
      });
    }
  };

  const isPendingConfirm =
    (confirm === "reset" && resetPassword.isPending) ||
    ((confirm === "deactivate" || confirm === "suspend") &&
      statusAction.isPending);

  return (
    <div className="relative flex-1 flex flex-col overflow-auto">
      {/* Decorative backdrop */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0 opacity-[0.3]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, rgba(15,23,42,0.06) 1px, transparent 0)",
            backgroundSize: "22px 22px",
          }}
        />
        <div className="absolute -top-40 -right-32 w-[480px] h-[480px] rounded-full bg-gradient-to-br from-[#7a4cff]/12 via-[#7a4cff]/6 to-transparent blur-3xl" />
        <div className="absolute -bottom-40 -left-32 w-[480px] h-[480px] rounded-full bg-gradient-to-tr from-[#3850d9]/12 via-[#3850d9]/6 to-transparent blur-3xl" />
      </div>

      <div className="relative z-10 flex flex-col gap-6 p-6">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm">
          <button
            type="button"
            onClick={() => router.push("/managers")}
            className="text-[#667085] cursor-pointer hover:text-[#101828] transition-colors"
          >
            Managers
          </button>
          <ArrowRight2 size={16} color="#667085" />
          <span className="text-[#101828] font-medium">Manager portfolio</span>
        </div>

        {manager.isError ? (
          <div className="rounded-xl border border-[#FECDCA] bg-[#FEF3F2] px-4 py-3 flex items-center gap-3">
            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white text-[#B42318]">
              <Warning2 size={16} color="currentColor" variant="Bold" />
            </span>
            <div className="flex-1 flex flex-col">
              <span className="text-sm font-semibold text-[#B42318]">
                Couldn&apos;t load this manager
              </span>
              <span className="text-xs text-[#B42318]/80">
                The manager may have been removed, or the request failed. Try
                again or head back to the list.
              </span>
            </div>
            <button
              type="button"
              onClick={() => manager.refetch()}
              disabled={manager.isFetching}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#B42318] bg-white ring-1 ring-inset ring-[#FECDCA] hover:bg-[#FEF3F2] disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
            >
              <Refresh
                size={12}
                color="currentColor"
                className={manager.isFetching ? "animate-spin" : undefined}
              />
              Retry
            </button>
          </div>
        ) : (
          <ManagerDetailsHeader
            manager={manager.data}
            isLoading={manager.isLoading}
            onEdit={handleEdit}
            onActivate={handleActivate}
            onDeactivate={() => setConfirm("deactivate")}
            onSuspend={() => setConfirm("suspend")}
            onResetPassword={() => setConfirm("reset")}
            pendingAction={pendingAction}
          />
        )}

        {/*
          BE owner now ships `stats: { totalClients, activeClients,
          assignedWarehouses }` scoped to this manager's warehouses, derived
          live. Prefer those over the legacy root-level fields. The
          `assignedWarehouses` count falls back to the relationship array
          length, which was the original source before the BE added the
          stats block.
        */}
        <ManagerPortfolioCards
          totalClients={
            manager.data?.stats?.totalClients ?? manager.data?.totalClients
          }
          activeClients={
            manager.data?.stats?.activeClients ?? manager.data?.activeClients
          }
          assignedWarehouses={
            manager.data?.stats?.assignedWarehouses ??
            (manager.data
              ? managerAssignedWarehouses(manager.data).length
              : undefined)
          }
          isLoading={manager.isLoading}
        />

        {/* Two-column layout: warehouses sidebar + clients table */}
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(340px,360px)_1fr] gap-6">
          <ManagerWarehousesPanel managerId={id} />

          {/*
            `min-w-0` is load-bearing: CSS grid tracks default to a min size
            of `auto` (the min-content of their contents). The clients table
            sets `min-w-[900px]`, so without `min-w-0` here the grid track
            refuses to shrink and the page overflows horizontally. With it,
            the track can collapse below the table's natural width and the
            table's own `overflow-x-auto` wrapper takes over.
          */}
          <div className="flex flex-col gap-3 min-w-0">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-[#101828]">
                Registered clients
              </h2>
              {typeof clients.data?.meta?.total === "number" &&
                !clients.isLoading && (
                  <span className="text-xs text-[#667085]">
                    {clients.data.meta.total} total
                  </span>
                )}
            </div>
            <ManagerClientsTable
              clients={clients.data?.items ?? []}
              meta={clients.data?.meta}
              isLoading={clients.isLoading}
              isError={clients.isError}
              isFetching={clients.isFetching}
              onRetry={() => clients.refetch()}
              page={clientsPage}
              onPageChange={setClientsPage}
              managerId={id}
            />
          </div>
        </div>
      </div>

      {/* Confirm modals */}
      <ConfirmActionModal
        opened={confirm === "deactivate"}
        title="Deactivate this manager?"
        description={
          <>
            <span className="font-semibold text-[#101828]">
              {manager.data ? managerFullName(manager.data) : "This manager"}
            </span>{" "}
            won&apos;t be able to sign in until reactivated. Existing receipts
            and assignments are preserved.
          </>
        }
        confirmLabel="Deactivate"
        pendingLabel="Deactivating…"
        tone="danger"
        isPending={isPendingConfirm}
        onCancel={() => {
          if (isPendingConfirm) return;
          setConfirm(null);
        }}
        onConfirm={runConfirmedAction}
      />

      <ConfirmActionModal
        opened={confirm === "suspend"}
        title="Suspend this manager?"
        description={
          <>
            Temporarily block{" "}
            <span className="font-semibold text-[#101828]">
              {manager.data ? managerFullName(manager.data) : "this manager"}
            </span>{" "}
            from signing in. You can lift the suspension at any time.
          </>
        }
        confirmLabel="Suspend"
        pendingLabel="Suspending…"
        tone="warning"
        isPending={isPendingConfirm}
        onCancel={() => {
          if (isPendingConfirm) return;
          setConfirm(null);
        }}
        onConfirm={runConfirmedAction}
      />

      <ConfirmActionModal
        opened={confirm === "reset"}
        title="Reset password?"
        description={
          <>
            A new temporary password will be generated for{" "}
            <span className="font-semibold text-[#101828]">
              {manager.data ? managerFullName(manager.data) : "this manager"}
            </span>
            . You&apos;ll see the credentials once — make sure to share them
            securely.
          </>
        }
        confirmLabel="Generate new password"
        pendingLabel="Generating…"
        tone="primary"
        isPending={isPendingConfirm}
        onCancel={() => {
          if (isPendingConfirm) return;
          setConfirm(null);
        }}
        onConfirm={runConfirmedAction}
      />

      {/* Credentials reveal (one-time) */}
      <ManagerCredentialsModal
        opened={Boolean(credentials)}
        managerName={
          manager.data ? managerFullName(manager.data) : null
        }
        credentials={credentials}
        context="reset"
        onClose={() => setCredentials(null)}
      />
    </div>
  );
}
