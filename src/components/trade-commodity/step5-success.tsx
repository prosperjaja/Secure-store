"use client";

import { useRouter } from "next/navigation";
import { TickCircle, ArrowRight } from "iconsax-reactjs";
import { motion } from "framer-motion";

import { Button } from "../ui/mantine/button";
import { useTrade } from "./trade-context";
import { formatUnit } from "../request-withdrawal/fee-utils";

const formatMoney = (value: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
  }).format(value);

const Row = ({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) => (
  <div className="flex items-center justify-between py-2.5 border-b border-dashed border-gray-200 last:border-0">
    <span className="text-xs font-medium text-[#667085]">{label}</span>
    <span className="text-sm font-semibold text-[#101828]">{value}</span>
  </div>
);

export const Step5Success = () => {
  const router = useRouter();
  const { trade, receipt, reset, goToStep } = useTrade();

  const unit = formatUnit(receipt?.unit);

  const goDashboard = () => {
    reset();
    router.push("/dashboard");
  };

  const newListing = () => {
    reset();
    goToStep(1);
  };

  return (
    <div className="flex items-center justify-center py-8">
      <div className="flex flex-col items-center gap-5 max-w-[560px] text-center w-full">
        {/* Animated success indicator with concentric pulses */}
        <span className="relative flex items-center justify-center h-28 w-28">
          <motion.span
            aria-hidden
            initial={{ scale: 0.6, opacity: 0.6 }}
            animate={{ scale: 1.6, opacity: 0 }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeOut",
            }}
            className="absolute inline-flex h-24 w-24 rounded-full bg-[#12B76A]/25"
          />
          <motion.span
            aria-hidden
            initial={{ scale: 0.6, opacity: 0.5 }}
            animate={{ scale: 1.4, opacity: 0 }}
            transition={{
              duration: 2,
              repeat: Infinity,
              ease: "easeOut",
              delay: 0.5,
            }}
            className="absolute inline-flex h-24 w-24 rounded-full bg-[#12B76A]/30"
          />
          <motion.span
            initial={{ scale: 0.4, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{
              type: "spring",
              stiffness: 260,
              damping: 18,
              delay: 0.1,
            }}
            className="relative inline-flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#12B76A] to-[#039855] ring-8 ring-[#ECFDF3] shadow-[0_18px_44px_-14px_rgba(18,183,106,0.55)]"
          >
            <TickCircle size={36} color="#fff" variant="Bold" />
          </motion.span>
        </span>

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.45,
            ease: [0.22, 1, 0.36, 1],
            delay: 0.25,
          }}
          className="flex flex-col gap-1.5"
        >
          <h2 className="text-2xl font-bold tracking-tight text-[#101828]">
            Listing pushed to the exchange
          </h2>
          <p className="text-sm text-[#475467] max-w-md mx-auto">
            Buyers can now place orders against your receipt. You&apos;ll see
            updates as soon as a settlement begins.
          </p>
        </motion.div>

        {trade && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.45,
              ease: [0.22, 1, 0.36, 1],
              delay: 0.4,
            }}
            className="relative w-full bg-white border border-gray-100 rounded-2xl p-5 flex flex-col gap-1 text-left shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden"
          >
            <span
              aria-hidden
              className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#12B76A] via-[#3CCB7F] to-[#12B76A] opacity-70"
            />

            <Row
              label="Reference"
              value={
                <span className="text-xs font-mono text-[#101828] break-all">
                  {trade.reference}
                </span>
              }
            />
            <Row
              label="Listing ID"
              value={
                <span className="text-xs font-mono text-[#101828] break-all">
                  {trade.id}
                </span>
              }
            />
            <Row label="Receipt" value={trade.listedReceipt} />
            <Row
              label="Quantity"
              value={
                <span className="tabular-nums">
                  {trade.quantity.toLocaleString()}
                  {unit ? ` ${unit}` : ""}
                </span>
              }
            />
            <Row
              label="Price per unit"
              value={
                <span className="tabular-nums">
                  {formatMoney(trade.pricePerUnit)}
                </span>
              }
            />
            <Row
              label="Total list price"
              value={
                <span className="tabular-nums bg-gradient-to-r from-[#3850d9] to-[#7a4cff] bg-clip-text text-transparent font-bold">
                  {formatMoney(trade.totalPrice)}
                </span>
              }
            />
            <Row
              label="Status"
              value={
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#ECFDF3] text-[#067647] ring-1 ring-inset ring-[#067647]/15">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#12B76A]" />
                  {trade.status ?? "OPEN"}
                </span>
              }
            />
          </motion.div>
        )}

        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: 0.45,
            ease: [0.22, 1, 0.36, 1],
            delay: 0.55,
          }}
          className="flex items-center gap-3 mt-2 flex-wrap justify-center"
        >
          <Button
            variant="default"
            onClick={newListing}
            classNames={{
              root: "!rounded-lg !border-[#D0D5DD] !h-10 !px-4 hover:!bg-gray-50 transition-colors",
            }}
          >
            List another receipt
          </Button>
          <Button
            variant="primary"
            onClick={goDashboard}
            rightSection={<ArrowRight size={16} color="#fff" />}
            classNames={{
              root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !h-10 !px-4 !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0",
            }}
          >
            Back to dashboard
          </Button>
        </motion.div>
      </div>
    </div>
  );
};
