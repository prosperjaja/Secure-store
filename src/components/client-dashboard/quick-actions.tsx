"use client";

import { ArrowRight, Box, Receive } from "iconsax-reactjs";
import { motion } from "framer-motion";
import { Button } from "../ui/mantine/button";
import { useRouter } from "next/navigation";

export const QuickActions = () => {
  const { push } = useRouter();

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
              onClick={() => push("/financing")}
            >
              Get Financing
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

    </div>
  );
};
