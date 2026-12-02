"use client";

import { ClientDetails } from "@/src/types/transaction";
import { Button } from "../ui/mantine/button";
import { Menu } from "@mantine/core";
import {
  ArrowDown2,
  Call,
  Hashtag,
  Briefcase,
  Location,
  Calendar,
  Box,
  BoxRemove,
  Convertshape2,
  Flash,
} from "iconsax-reactjs";
import { useDrawerContext } from "../providers/drawer-provider";
import { useAuth } from "../../contexts/auth-context";
import { UserRole } from "../../types/auth";
import { DepositCommodityForm } from "./deposit-commodity-form";
import { RequestWithdrawalSetup } from "../request-withdrawal/request-withdrawal-setup";
import { TradeCommoditySetup } from "../trade-commodity/trade-commodity-setup";
import { useRouter, useSearchParams } from "next/navigation";
import { PageHeader } from "../ui/page";
import { StatusBadge } from "../ui/status-badge";
import { gray, semantic } from "../ui/tokens";

interface ClientHeaderProps {
  client: ClientDetails;
}

const STATUS_LABEL: Record<ClientDetails["status"], string> = {
  active: "ACTIVE",
  pending: "PENDING",
  inactive: "INACTIVE",
};

const Meta = ({
  icon: Icon,
  children,
}: {
  icon: typeof Call;
  children: React.ReactNode;
}) => (
  <span className="inline-flex min-w-0 items-center gap-1.5">
    <Icon size={14} color={gray[400]} />
    <span className="truncate">{children}</span>
  </span>
);

/** Wide on desktop, full width on phones. */
const DRAWER_SIZE = "xl";

export const ClientHeader = ({ client }: ClientHeaderProps) => {
  const { openDrawer, closeDrawer } = useDrawerContext();
  const router = useRouter();
  const managerId = useSearchParams()?.get("managerId");
  // Only the manager acts on a client; anyone else (a tenant admin looking
  // in) reads.
  const { user } = useAuth();
  const readOnly =
    Boolean(managerId) || user?.role !== UserRole.WAREHOUSE_MANAGER;

  const handleDeposit = () => {
    openDrawer({
      withCloseButton: true,
      title: "Record a deposit",
      component: (
        <DepositCommodityForm
          clientId={client.id}
          clientName={client.name}
          onClose={closeDrawer}
        />
      ),
      size: DRAWER_SIZE,
    });
  };

  const handleWithdrawal = () => {
    openDrawer({
      withCloseButton: true,
      title: "Withdraw for a client",
      component: <RequestWithdrawalSetup onBehalfClientId={client.id} />,
      size: DRAWER_SIZE,
    });
  };

  const handleTrade = () => {
    openDrawer({
      withCloseButton: true,
      title: "List for trade for a client",
      component: <TradeCommoditySetup onBehalfClientId={client.id} />,
      size: DRAWER_SIZE,
    });
  };

  const pending = client.actionNeeded?.total ?? 0;
  const dispatchCount = client.actionNeeded?.withdrawalDispatches ?? 0;
  const hasAction = pending > 0 && !readOnly;

  return (
    <PageHeader
      eyebrow="Client"
      documentTitle={client.name}
      title={
        <span className="flex flex-wrap items-center gap-3">
          {client.name}
          <StatusBadge status={STATUS_LABEL[client.status] ?? "INACTIVE"} />
        </span>
      }
      meta={
        <span className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
          <Meta icon={Hashtag}>{client.clientId}</Meta>
          <Meta icon={Call}>{client.phoneNumber}</Meta>
          <Meta icon={Briefcase}>{client.occupation}</Meta>
          <Meta icon={Location}>{client.residentialAddress}</Meta>
          <Meta icon={Calendar}>Last activity {client.lastActivity}</Meta>
        </span>
      }
      actions={
        <>
          {/* Drops the WM into withdrawal management on the "Awaiting
              dispatch" tab — the APPROVED withdrawals where the WM
              physically owes a dispatch. The full queue, not filtered to
              this client. Hidden when there's nothing to do. */}
          {hasAction && (
            <Button
              variant="default"
              size="md"
              onClick={() =>
                router.push(`/withdrawal-management?tab=approved`)
              }
              title={`${dispatchCount} approved withdrawal${
                dispatchCount === 1 ? "" : "s"
              } awaiting dispatch — open the queue`}
              leftSection={
                <Flash size={16} color={semantic.warning[500]} variant="Bold" />
              }
            >
              Action needed
              <span className="ml-1.5 rounded-md bg-warning-50 px-1.5 text-xs font-medium text-warning-700 tabular-nums">
                {pending}
              </span>
            </Button>
          )}

          {!readOnly && (
            <Menu shadow="md" width={210} position="bottom-end">
              <Menu.Target>
                <Button
                  variant="primary"
                  size="md"
                  rightSection={<ArrowDown2 size={16} color="#fff" />}
                >
                  Perform transaction
                </Button>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item
                  leftSection={<Box size={16} color={gray[500]} />}
                  onClick={handleDeposit}
                >
                  Deposit commodity
                </Menu.Item>
                <Menu.Item
                  leftSection={<BoxRemove size={16} color={gray[500]} />}
                  onClick={handleWithdrawal}
                >
                  Request withdrawal
                </Menu.Item>
                <Menu.Item
                  leftSection={<Convertshape2 size={16} color={gray[500]} />}
                  onClick={handleTrade}
                >
                  Trade commodity
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          )}
        </>
      }
    />
  );
};
