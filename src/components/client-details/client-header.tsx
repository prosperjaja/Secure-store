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
  Bank,
  Flash,
} from "iconsax-reactjs";
import clsx from "clsx";
import { useDrawerContext } from "../providers/drawer-provider";
import { DepositCommodityForm } from "./deposit-commodity-form";
import { RequestWithdrawalSetup } from "../request-withdrawal/request-withdrawal-setup";
import { LoanSetup } from "../loan/loan-setup";
import { TradeCommoditySetup } from "../trade-commodity/trade-commodity-setup";
import { useRouter, useSearchParams } from "next/navigation";

interface ClientHeaderProps {
  client: ClientDetails;
}

const STATUS_STYLES: Record<
  string,
  { pill: string; dot: string; label: string }
> = {
  active: {
    pill: "bg-[#ECFDF3] text-[#067647] ring-[#067647]/15",
    dot: "bg-[#12B76A]",
    label: "Active",
  },
  pending: {
    pill: "bg-[#FFFAEB] text-[#B54708] ring-[#B54708]/15",
    dot: "bg-[#F79009]",
    label: "Pending",
  },
  inactive: {
    pill: "bg-[#F9FAFB] text-[#475467] ring-[#475467]/15",
    dot: "bg-[#667085]",
    label: "Inactive",
  },
};

const initials = (name: string) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "C";

const Meta = ({
  icon: Icon,
  children,
}: {
  icon: typeof Call;
  children: React.ReactNode;
}) => (
  <span className="inline-flex items-center gap-1.5 text-sm text-[#475467]">
    <Icon size={15} color="#98A2B3" />
    <span className="font-medium text-[#344054]">{children}</span>
  </span>
);

export const ClientHeader = ({ client }: ClientHeaderProps) => {
  const { openDrawer, closeDrawer } = useDrawerContext();
  const router = useRouter();
  const managerId = useSearchParams()?.get("managerId");

  const handleDeposit = () => {
    openDrawer({
      component: (
        <DepositCommodityForm
          clientId={client.id}
          clientName={client.name}
          onClose={closeDrawer}
        />
      ),
      size: "60%",
    });
  };

  const handleWithdrawal = () => {
    openDrawer({
      component: <RequestWithdrawalSetup onBehalfClientId={client.id} />,
      size: "60%",
    });
  };

  const handleTrade = () => {
    openDrawer({
      component: <TradeCommoditySetup onBehalfClientId={client.id} />,
      size: "60%",
    });
  };

  const handleLoan = () => {
    openDrawer({
      component: <LoanSetup onBehalfClientId={client.id} />,
      size: "60%",
    });
  };

  const s = STATUS_STYLES[client.status] ?? STATUS_STYLES.inactive;

  return (
    <div className="relative overflow-hidden bg-white rounded-2xl border border-gray-100 ring-1 ring-inset ring-black/[0.03] shadow-[0_1px_2px_rgba(16,24,40,0.04),0_10px_30px_-18px_rgba(16,24,40,0.16)] p-5">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -right-16 w-72 h-72 rounded-full bg-gradient-to-br from-[#7a4cff]/10 via-[#3850d9]/8 to-transparent blur-3xl"
      />

      <div className="relative flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        {/* Identity */}
        <div className="flex items-start gap-4">
          <span className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-gradient-to-br from-[#3850d9] to-[#7a4cff] text-white text-lg font-bold shadow-[0_10px_24px_-10px_rgba(56,80,217,0.7)] ring-1 ring-inset ring-white/30 shrink-0">
            {initials(client.name)}
          </span>
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl font-bold tracking-tight text-[#101828]">
                {client.name}
              </h1>
              <span
                className={clsx(
                  "inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ring-1 ring-inset",
                  s.pill
                )}
              >
                <span className={clsx("w-1.5 h-1.5 rounded-full", s.dot)} />
                {s.label}
              </span>
            </div>
            <div className="flex items-center gap-x-5 gap-y-1.5 flex-wrap">
              <Meta icon={Call}>{client.phoneNumber}</Meta>
              <Meta icon={Hashtag}>{client.clientId}</Meta>
              <Meta icon={Briefcase}>{client.occupation}</Meta>
            </div>
            <div className="flex items-center gap-x-5 gap-y-1.5 flex-wrap pt-0.5">
              <Meta icon={Location}>{client.residentialAddress}</Meta>
              <Meta icon={Calendar}>
                Last activity: {client.lastActivity}
              </Meta>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-3 shrink-0">
          {(() => {
            const pending = client.actionNeeded?.total ?? 0;
            const dispatchCount =
              client.actionNeeded?.withdrawalDispatches ?? 0;
            const hasAction = pending > 0;
            // Drop the WM into withdrawal management on the "Awaiting
            // dispatch" tab — these are the APPROVED withdrawals where
            // the WM physically owes a dispatch. The full queue, not
            // filtered to this client.
            const handleClick = () => {
              if (!hasAction) return;
              router.push(`/withdrawal-management?tab=approved`);
            };
            return (
              <button
                type="button"
                disabled={!hasAction}
                onClick={handleClick}
                title={
                  hasAction
                    ? `${dispatchCount} approved withdrawal${
                        dispatchCount === 1 ? "" : "s"
                      } awaiting dispatch — open the queue`
                    : "Nothing to do right now"
                }
                className={clsx(
                  "inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg text-sm font-semibold ring-1 ring-inset transition-colors",
                  hasAction
                    ? "text-[#B54708] bg-[#FFFAEB] ring-[#B54708]/15 hover:bg-[#FEF0C7] cursor-pointer"
                    : "text-[#98A2B3] bg-[#F9FAFB] ring-[#E4E7EC] cursor-not-allowed"
                )}
              >
                <Flash
                  size={16}
                  color={hasAction ? "#B54708" : "#98A2B3"}
                  variant="Bold"
                />
                Action needed
              </button>
            );
          })()}

          {!managerId && (
            <Menu
              shadow="lg"
              width={200}
              radius="md"
              position="bottom-end"
              transitionProps={{ transition: "pop", duration: 150 }}
              classNames={{
                dropdown:
                  "!p-1.5 !border !border-gray-100 !shadow-[0_16px_40px_-16px_rgba(16,24,40,0.28)]",
                item: "!rounded-lg !text-sm !font-medium !text-[#344054] hover:!bg-[#F4F3FF] hover:!text-[#5925DC]",
              }}
            >
              <Menu.Target>
                <Button
                  classNames={{
                    root: "!bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !rounded-lg !h-10 !px-4 !shadow-[0_8px_20px_-8px_rgba(74,58,255,0.6)] !border-0 !flex !items-center !gap-2",
                  }}
                >
                  Perform transaction
                  <ArrowDown2 size={16} color="#fff" />
                </Button>
              </Menu.Target>

              <Menu.Dropdown>
                <Menu.Label className="!text-[10px] !uppercase !tracking-wider !text-[#98A2B3]">
                  Transactions
                </Menu.Label>
                <Menu.Item
                  leftSection={<Box size={16} color="currentColor" />}
                  onClick={handleDeposit}
                >
                  Deposit commodity
                </Menu.Item>
                <Menu.Item
                  leftSection={<BoxRemove size={16} color="currentColor" />}
                  onClick={handleWithdrawal}
                >
                  Request withdrawal
                </Menu.Item>
                <Menu.Item
                  leftSection={
                    <Convertshape2 size={16} color="currentColor" />
                  }
                  onClick={handleTrade}
                >
                  Trade commodity
                </Menu.Item>
                <Menu.Item
                  leftSection={<Bank size={16} color="currentColor" />}
                  onClick={handleLoan}
                >
                  Take a loan
                </Menu.Item>
              </Menu.Dropdown>
            </Menu>
          )}
        </div>
      </div>
    </div>
  );
};
