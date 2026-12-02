"use client";

import { useMemo, useState } from "react";

import {
  ManagerCredentials,
  managerAssignedWarehouses,
  managerFullName,
} from "../../api/types/managers";
import { useDrawerContext } from "../providers/drawer-provider";
import { EmptyState } from "../shared/empty-state";
import { Page } from "../ui/page";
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
      title: "Edit manager",
      component: (
        <AddManagerForm
          initialManager={manager.data}
          onClose={closeDrawer}
          onUpdated={() => closeDrawer()}
        />
      ),
      size: "lg",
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
    <Page>
      {manager.isError ? (
        <div className="rounded-xl border border-gray-200 bg-white shadow-xs">
          <EmptyState
            tone="error"
            title="Couldn't load this manager"
            description="The manager may have been removed, or the request failed. Try again or go back to the list."
            action={
              <button
                type="button"
                onClick={() => manager.refetch()}
                disabled={manager.isFetching}
                className="text-sm font-medium text-brand-700 hover:underline disabled:opacity-50"
              >
                Try again
              </button>
            }
          />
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

      {/* Prefer the BE's live `stats` block; fall back to legacy root fields
          and the assignment array length. */}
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

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(300px,340px)_1fr]">
        <div className="min-w-0">
          <ManagerWarehousesPanel
            managerId={id}
            managerStatus={manager.data?.status}
          />
        </div>

        {/* `min-w-0` lets the grid track shrink so the table scrolls inside
            its own card instead of widening the page. */}
        <section className="flex min-w-0 flex-col gap-3">
          <div className="flex items-baseline gap-2">
            <h2 className="text-base font-semibold tracking-tight text-gray-900">
              Registered clients
            </h2>
            {typeof clients.data?.meta?.total === "number" &&
              !clients.isLoading && (
                <span className="text-sm text-gray-500 tabular-nums">
                  {clients.data.meta.total.toLocaleString()}
                </span>
              )}
          </div>
          <ManagerClientsTable
            clients={clients.data?.items ?? []}
            meta={clients.data?.meta}
            isLoading={clients.isLoading}
            isError={clients.isError}
            onRetry={() => clients.refetch()}
            page={clientsPage}
            onPageChange={setClientsPage}
            managerId={id}
          />
        </section>
      </div>

      {/* Confirm modals */}
      <ConfirmActionModal
        opened={confirm === "deactivate"}
        title="Deactivate this manager?"
        description={
          <>
            <span className="font-medium text-gray-900">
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
            <span className="font-medium text-gray-900">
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
            We&apos;ll email{" "}
            <span className="font-medium text-gray-900">
              {manager.data ? managerFullName(manager.data) : "this manager"}
            </span>{" "}
            a link to set a new password. Their current password keeps
            working until they do.
          </>
        }
        confirmLabel="Send link"
        pendingLabel="Sending…"
        tone="primary"
        isPending={isPendingConfirm}
        onCancel={() => {
          if (isPendingConfirm) return;
          setConfirm(null);
        }}
        onConfirm={runConfirmedAction}
      />

      {/* Where the link went, with the sign-in details */}
      <ManagerCredentialsModal
        opened={Boolean(credentials)}
        managerName={
          manager.data ? managerFullName(manager.data) : null
        }
        managerCode={manager.data?.managerCode}
        credentials={credentials}
        context="reset"
        onClose={() => setCredentials(null)}
      />
    </Page>
  );
}
