"use client";

import { ArrowRight } from "iconsax-reactjs";

const actions = [
  {
    label: "Onboarded Institution",
    bg: "#F0FDF4",
    hoverBg: "#DCFCE7",
  },
  {
    label: "Create User",
    bg: "#FFFFFF",
    hoverBg: "#F9FAFB",
  },
  {
    label: "View Monitoring",
    bg: "#F0FDF4",
    hoverBg: "#DCFCE7",
  },
  {
    label: "Generate Report",
    bg: "#FFFFFF",
    hoverBg: "#F9FAFB",
  },
];

export const QuickActions = () => {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-xs font-semibold text-[#667085] uppercase tracking-wide">
        Quick Action
      </h3>

      <div className="flex flex-col gap-2">
        {actions.map((action, idx) => (
          <button
            key={idx}
            className="flex items-center justify-between px-4 py-3 rounded-lg border border-[#E5E7EB] cursor-pointer transition-colors"
            style={{ backgroundColor: action.bg }}
            onMouseEnter={(e) =>
              (e.currentTarget.style.backgroundColor = action.hoverBg)
            }
            onMouseLeave={(e) =>
              (e.currentTarget.style.backgroundColor = action.bg)
            }
          >
            <span className="text-sm font-medium text-[#101828]">
              {action.label}
            </span>
            <ArrowRight size={16} color="#101828" />
          </button>
        ))}
      </div>
    </div>
  );
};
