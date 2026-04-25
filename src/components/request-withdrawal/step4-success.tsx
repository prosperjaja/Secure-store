"use client";

import { useRouter } from "next/navigation";
import { TickCircle } from "iconsax-reactjs";
import { useWithdrawal } from "./withdrawal-context";
import { Button } from "../ui/mantine/button";
import { formatCurrency, formatUnit } from "./fee-utils";
import { withdrawalRoutes } from "../../api";
import { notifyError } from "../../lib/notifications";

export const Step4Success = () => {
  const router = useRouter();
  const { withdrawal, calculation, prefill, selectedReceipt, form, reset } =
    useWithdrawal();

  const goHome = () => {
    reset();
    router.push("/dashboard");
  };

  const goReceipts = () => {
    reset();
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
    <div className="flex items-center justify-center py-12">
      <div className="flex flex-col items-center gap-4 max-w-[520px] text-center">
        <span className="relative flex items-center justify-center">
          <span className="absolute inline-flex h-20 w-20 rounded-full bg-[#ECFDF3]" />
          <span className="relative inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#D1FADF] ring-8 ring-[#ECFDF3]">
            <TickCircle size={32} color="#039855" variant="Bold" />
          </span>
        </span>

        <div className="flex flex-col gap-1">
          <h2 className="text-xl font-semibold text-[#101828]">
            Withdrawal request submitted
          </h2>
          <p className="text-sm text-[#667085]">
            Your payment confirmation has been recorded and your receipt is on
            the way.
          </p>
        </div>

        {withdrawal && (
          <div className="w-full bg-white border border-[#E5E7EB] rounded-xl p-5 flex flex-col gap-3 text-left">
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#667085]">Reference</span>
              <span className="text-sm font-mono text-[#101828] break-all">
                {withdrawal.id}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#667085]">Commodity</span>
              <span className="text-sm font-medium text-[#101828]">
                {prefill?.receiptDetails?.commodity ??
                  selectedReceipt?.commodity ??
                  "—"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#667085]">Quantity</span>
              <span className="text-sm font-medium text-[#101828]">
                {form.quantity}
                {selectedReceipt?.unit
                  ? ` ${formatUnit(selectedReceipt.unit)}`
                  : ""}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#667085]">Total paid</span>
              <span className="text-sm font-semibold text-[#101828]">
                ₦{formatCurrency(calculation?.totalFee ?? 0)}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-xs text-[#667085]">Status</span>
              <span className="text-xs font-medium text-[#067647] bg-[#ECFDF3] border border-[#ABEFC6] rounded-full px-2 py-0.5">
                {withdrawal.status ?? "COMPLETED"}
              </span>
            </div>
          </div>
        )}

        <div className="flex items-center gap-3 mt-2">
          <Button
            variant="outline"
            onClick={downloadPdf}
            classNames={{ root: "!rounded-lg !border-[#D0D5DD] !px-4 !h-10" }}
          >
            Download PDF
          </Button>
          <Button
            variant="outline"
            onClick={goReceipts}
            classNames={{ root: "!rounded-lg !border-[#D0D5DD] !px-4 !h-10" }}
          >
            View receipts
          </Button>
          <Button
            variant="primary"
            onClick={goHome}
            classNames={{
              root: "!rounded-lg !bg-[#4F46E5] hover:!bg-[#4338CA] !px-4 !h-10",
            }}
          >
            Back to dashboard
          </Button>
        </div>
      </div>
    </div>
  );
};
