"use client";

import { ArrowRight, Box, Receive } from "iconsax-reactjs";
import { Skeleton } from "@mantine/core";
import { motion } from "framer-motion";
import { Button } from "../ui/mantine/button";
import { useRouter } from "next/navigation";
import { useReceiptStats } from "../../hooks/receipts/use-receipt-stats";

export const QuickActions = () => {
  const { push } = useRouter();
  const { data, isLoading } = useReceiptStats();

  const systemStatus = [
    {
      label: "Total Deposits",
      value: data?.totalIssued ?? 0,
    },
    {
      label: "Total Withdrawals",
      value: data?.totalWithdrawn ?? 0,
    },
  ];

  return (
    <div
      className="relative overflow-hidden flex items-center justify-between gap-3 p-5 rounded-2xl w-full shadow-[0_14px_38px_-18px_rgba(40,30,160,0.45)]"
      style={{
        backgroundImage:
          "radial-gradient(at 12% 28%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
      }}
    >
      {/* Decorative orbs */}
      <div className="pointer-events-none absolute -top-20 -right-12 w-64 h-64 rounded-full bg-[#7a4cff]/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 left-1/3 w-72 h-72 rounded-full bg-[#3850d9]/30 blur-3xl" />

      {/* Subtle grid texture */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />

      <div className="relative flex flex-col gap-2 z-10">
        <span className="flex flex-col">
          <h3 className="text-white text-xl font-semibold tracking-tight">
            Quick Actions
          </h3>
          <p className="text-white/80 text-sm font-medium">
            Manage your warehouse operations efficiently
          </p>
        </span>
        <div className="flex items-center gap-2 my-3">
          <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.97 }} transition={{ duration: 0.18 }}>
            <Button
              variant="primary"
              size="sm"
              leftSection={<Box size={16} color="#fff" />}
              classNames={{
                root: "!rounded-lg !bg-white/15 !backdrop-blur-lg !border !border-white/30 !shadow-lg !font-medium hover:!bg-white/25 transition-colors",
                label: "!text-[#fff] !font-semibold !font-sans !text-sm",
              }}
              onClick={() => push("/loan")}
            >
              Take Loan
            </Button>
          </motion.div>
          <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.97 }} transition={{ duration: 0.18 }}>
            <Button
              variant="primary"
              size="sm"
              leftSection={<Receive size={16} color="#3850d9" />}
              classNames={{
                root: "!rounded-lg !bg-[#fff] hover:!bg-white/95 !shadow-[0_6px_20px_-6px_rgba(0,0,0,0.25)] transition-colors",
                label: "!text-[#3850d9] !font-semibold !font-sans !text-sm",
              }}
              onClick={() => push("/request-withdrawal")}
            >
              Request Withdrawal
            </Button>
          </motion.div>
          <motion.div whileHover={{ y: -1 }} whileTap={{ scale: 0.97 }} transition={{ duration: 0.18 }}>
            <Button
              variant="primary"
              size="sm"
              leftSection={<ArrowRight size={16} color="#fff" />}
              classNames={{
                root: "!rounded-lg !border !border-white/30 !shadow-lg !font-medium !bg-transparent hover:!bg-white/10 transition-colors",
                label: "!text-[#fff] !font-semibold !font-sans !text-sm",
              }}
              onClick={() => push("/commodity-management")}
            >
              Trade Commodities
            </Button>
          </motion.div>
        </div>
      </div>

      <motion.figure
        initial={{ opacity: 0, x: 12 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.1 }}
        className="relative z-10 rounded-xl bg-white/15 backdrop-blur-xl border border-white/25 shadow-[0_8px_30px_rgba(0,0,0,0.12)] flex flex-col p-3 gap-2 min-w-[240px]"
      >
        <div className="flex items-center justify-between">
          <p className="text-white text-sm font-semibold tracking-tight">System Status</p>
          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-white/90 bg-white/15 border border-white/20 rounded-full px-2 py-0.5">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-300" />
            </span>
            Live
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          {systemStatus.map((status, idx) => (
            <span
              key={idx}
              className="flex items-center justify-between gap-2 rounded-lg bg-white/5 px-2 py-1.5"
            >
              <p className="text-white/85 text-xs font-medium">{status.label}</p>
              {isLoading ? (
                <Skeleton height={14} width={40} />
              ) : (
                <p className="text-white text-sm font-semibold tabular-nums">
                  {status.value.toLocaleString()}
                </p>
              )}
            </span>
          ))}
        </div>
      </motion.figure>
    </div>
  );
};
