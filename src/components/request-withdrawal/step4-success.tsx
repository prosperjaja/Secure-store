"use client";

import { useRouter } from "next/navigation";
import { TickCircle, ArrowRight, DocumentDownload } from "iconsax-reactjs";
import { motion } from "framer-motion";
import { useWithdrawal } from "./withdrawal-context";
import { Button } from "../ui/mantine/button";
import { formatCurrency, formatUnit } from "./fee-utils";
import { withdrawalRoutes } from "../../api";
import { notifyError } from "../../lib/notifications";
import { useDrawerContext } from "../providers/drawer-provider";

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

export const Step4Success = () => {
  const router = useRouter();
  const {
    withdrawal,
    calculation,
    prefill,
    selectedReceipt,
    form,
    reset,
    onBehalfClientId,
  } = useWithdrawal();
  const isOnBehalf = Boolean(onBehalfClientId);
  // `closeDrawer` is a no-op when the flow is rendered on the standalone
  // /request-withdrawal route — the drawer state simply isn't open. Calling
  // it unconditionally lets the WM flow (which is always drawer-hosted)
  // dismiss cleanly without prop-drilling an onClose callback.
  const { closeDrawer } = useDrawerContext();

  const goHome = () => {
    reset();
    closeDrawer();
    router.push("/dashboard");
  };

  const goReceipts = () => {
    reset();
    closeDrawer();
    router.push("/receipt-management");
  };

  const downloadPdf = async () => {
    if (!withdrawal?.id) return;
    try {
      const res = await withdrawalRoutes.summaryPdf(withdrawal.id);
      const blob = new Blob([res.data], { type: "application/pdf" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `withdrawal-${withdrawal.id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      notifyError(err, "Couldn't download receipt");
    }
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
            {isOnBehalf
              ? "Payment collected"
              : "Withdrawal request submitted"}
          </h2>
          <p className="text-sm text-[#475467] max-w-md mx-auto">
            {isOnBehalf
              ? "We've logged the payment you collected at the desk. The tenant admin will review and approve the withdrawal next."
              : "Your payment confirmation has been recorded and your receipt is on the way."}
          </p>
        </motion.div>

        {withdrawal && (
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
                  {withdrawal.id}
                </span>
              }
            />
            <Row
              label="Commodity"
              value={
                prefill?.receiptDetails?.commodity ??
                selectedReceipt?.commodity ??
                "—"
              }
            />
            <Row
              label="Quantity"
              value={
                <span className="tabular-nums">
                  {form.quantity}
                  {selectedReceipt?.unit
                    ? ` ${formatUnit(selectedReceipt.unit)}`
                    : ""}
                </span>
              }
            />
            <Row
              label={isOnBehalf ? "Collected" : "Total paid"}
              value={
                <span className="tabular-nums text-[#3850d9]">
                  ₦{formatCurrency(calculation?.totalFee ?? 0)}
                </span>
              }
            />
            <Row
              label="Status"
              value={
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-[#ECFDF3] text-[#067647] ring-1 ring-inset ring-[#067647]/15">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#12B76A]" />
                  {withdrawal.status ??
                    (isOnBehalf ? "PAID_PENDING_APPROVAL" : "COMPLETED")}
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
            variant="outline"
            onClick={downloadPdf}
            leftSection={<DocumentDownload size={16} color="#344054" />}
            classNames={{
              root: "!rounded-lg !border-[#D0D5DD] !px-4 !h-10 hover:!bg-gray-50 transition-colors",
            }}
          >
            Download PDF
          </Button>
          <Button
            variant="outline"
            onClick={goReceipts}
            classNames={{
              root: "!rounded-lg !border-[#D0D5DD] !px-4 !h-10 hover:!bg-gray-50 transition-colors",
            }}
          >
            View receipts
          </Button>
          <Button
            variant="primary"
            onClick={goHome}
            rightSection={<ArrowRight size={16} color="#fff" />}
            classNames={{
              root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !px-4 !h-10 !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0",
            }}
          >
            Back to dashboard
          </Button>
        </motion.div>
      </div>
    </div>
  );
};
