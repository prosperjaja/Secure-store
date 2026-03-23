"use client";

const stats = [
  {
    title: "ACTIVE TENANT",
    value: "255",
    subtitle: "+13 registered last 2 months",
  },
  {
    title: "ACTIVE FINANCIERS",
    value: "55",
    subtitle: "+13 registered last 2 months",
  },
  {
    title: "ACTIVE EXCHANGERS",
    value: "45",
    subtitle: "+13 registered last 2 months",
  },
];

export const BottomStatCards = () => {
  return (
    <div className="grid grid-cols-3 gap-4">
      {stats.map((stat, idx) => (
        <div
          key={idx}
          className="bg-white rounded-xl border border-[#E5E7EB] p-4 flex flex-col gap-2"
        >
          <p className="text-xs font-medium text-[#667085] uppercase tracking-wide">
            {stat.title}
          </p>
          <h3 className="text-3xl font-bold text-[#101828]">{stat.value}</h3>
          <p className="text-xs text-[#667085]">{stat.subtitle}</p>
        </div>
      ))}
    </div>
  );
};
