"use client";

import { ArrowRight } from "iconsax-reactjs";

const quickNavData = [
  { label: "Pending Tenant", count: 3, href: "/tenant-request" },
  { label: "Pending Warehouses", count: 3, href: "/tenant-request" },
  { label: "Approved Tenant", count: 8, href: "/tenant-request" },
  { label: "Approved Warehouses", count: 15, href: "/tenant-request" },
];

export const QuickNavCards = () => {
  return (
    <div className="grid grid-cols-4 gap-4">
      {quickNavData.map((item, idx) => (
        <button
          key={idx}
          className="bg-white rounded-xl border border-[#E5E7EB] px-4 py-3 flex items-center justify-between cursor-pointer hover:bg-gray-50 transition-colors"
        >
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-[#344054]">
              {item.label}
            </span>
            <span className="text-sm font-bold text-[#101828]">
              {item.count}
            </span>
          </div>
          <ArrowRight size={16} color="#344054" />
        </button>
      ))}
    </div>
  );
};
