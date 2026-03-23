"use client";

type OverdueLoan = {
  id: string;
  loanRef: string;
  client: string;
  amount: string;
  maturedDate: string;
};

const mockOverdueLoans: OverdueLoan[] = [
  {
    id: "1",
    loanRef: "LR-2024-0089",
    client: "AgriCorp Pvt Ltd",
    amount: "2,38,485",
    maturedDate: "7/18/2024",
  },
];

export const OverdueLoanSection = () => {
  return (
    <div className="bg-[#FFF7F7] rounded-xl border border-[#E5E7EB] p-5">
      {/* Title */}
      <h3 className="text-base font-semibold text-[#DC2626] mb-4">
        Overdue Loan Requiring Attention
      </h3>

      {/* Loan rows */}
      <div className="flex flex-col gap-3">
        {mockOverdueLoans.map((loan) => (
          <div
            key={loan.id}
            className="flex items-center justify-between"
          >
            <div className="flex flex-col gap-0.5">
              <p className="text-sm font-semibold text-[#101828]">
                {loan.loanRef}
              </p>
              <p className="text-xs text-[#667085]">{loan.client}</p>
            </div>

            <div className="flex items-center gap-6">
              <div className="text-right">
                <p className="text-sm font-semibold text-[#101828]">
                  {loan.amount}
                </p>
                <p className="text-xs text-[#667085]">
                  Matured: {loan.maturedDate}
                </p>
              </div>

              <span className="px-4 py-1.5 text-xs font-medium text-[#DC2626] border border-[#DC2626] rounded-full">
                Overdue
              </span>

              <button className="py-1.5 px-4 flex items-center justify-center bg-white rounded-lg border border-[#e8e8e8] cursor-pointer active:scale-95 transition-transform duration-150">
                <p className="text-sm font-medium text-[#000]">See All</p>
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
