import React from "react";
import { ShieldTick, FlashCircle, Box1 } from "iconsax-reactjs";

import { WhiteLogo } from "../shared/icons";

interface AuthWrapperProps {
  description: string;
  form: React.ReactNode;
}

const FEATURES = [
  {
    icon: <ShieldTick size={18} color="#fff" variant="Bold" />,
    title: "Secure by design",
    body: "Bank-grade encryption protects every receipt and transfer.",
  },
  {
    icon: <FlashCircle size={18} color="#fff" variant="Bold" />,
    title: "Real-time visibility",
    body: "Track deposits, pledges and trades the moment they happen.",
  },
  {
    icon: <Box1 size={18} color="#fff" variant="Bold" />,
    title: "End-to-end commodities",
    body: "From deposit to withdrawal — one workflow, one place.",
  },
];

export const AuthWrapper = ({ description, form }: AuthWrapperProps) => {
  return (
    <div className="flex items-stretch h-[100dvh] overflow-auto w-full">
      {/* Form panel */}
      <section className="relative flex items-center justify-center bg-white flex-1 h-full overflow-auto">
        {/* Soft backdrop */}
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            aria-hidden
            className="absolute inset-0 opacity-[0.3]"
            style={{
              backgroundImage:
                "radial-gradient(circle at 1px 1px, rgba(15,23,42,0.06) 1px, transparent 0)",
              backgroundSize: "22px 22px",
            }}
          />
          <div className="absolute -top-40 -left-32 w-[420px] h-[420px] rounded-full bg-gradient-to-br from-[#7a4cff]/12 via-[#7a4cff]/6 to-transparent blur-3xl" />
          <div className="absolute -bottom-40 -right-32 w-[420px] h-[420px] rounded-full bg-gradient-to-tr from-[#3850d9]/12 via-[#3850d9]/6 to-transparent blur-3xl" />
        </div>
        <div className="relative z-10 w-full">{form}</div>
      </section>

      {/* Hero panel */}
      <section
        className="relative hidden lg:flex flex-1 h-full flex-col justify-between overflow-hidden text-white p-[clamp(2.5rem,3.5vw,4.5rem)]"
        style={{
          backgroundImage:
            "radial-gradient(at 14% 18%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 86% 82%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
        }}
      >
        {/* Decorative orbs */}
        <div className="pointer-events-none absolute -top-40 -right-32 w-[520px] h-[520px] rounded-full bg-[#7a4cff]/35 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 -left-32 w-[480px] h-[480px] rounded-full bg-[#3850d9]/35 blur-3xl" />
        <div className="pointer-events-none absolute top-1/3 left-1/2 -translate-x-1/2 w-[360px] h-[360px] rounded-full bg-[#22c55e]/8 blur-3xl" />

        {/* Subtle grid texture */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        {/* Top — logo + live pill */}
        <div className="relative flex items-center justify-between gap-4">
          <WhiteLogo />
          <span className="inline-flex items-center gap-1.5 self-start text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2.5 py-1 rounded-full text-white/95">
            <span className="relative flex h-1.5 w-1.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-300" />
            </span>
            Live
          </span>
        </div>

        {/* Middle — heading + features */}
        <div className="relative flex flex-col gap-8 max-w-[440px]">
          <div className="flex flex-col gap-3">
            <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2.5 py-1 rounded-full text-white/95">
              SecureStore
            </span>
            <h2 className="text-white font-bold text-[clamp(1.75rem,2.4vw,2.5rem)] leading-tight tracking-tight whitespace-pre-line">
              {description}
            </h2>
          </div>

          <ul className="flex flex-col gap-3">
            {FEATURES.map((f) => (
              <li
                key={f.title}
                className="flex items-start gap-3 rounded-xl bg-white/5 border border-white/10 backdrop-blur-sm p-3"
              >
                <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white/15 border border-white/20 flex-shrink-0">
                  {f.icon}
                </span>
                <div className="flex flex-col gap-0.5">
                  <span className="text-sm font-bold tracking-tight">
                    {f.title}
                  </span>
                  <span className="text-xs text-white/70 leading-relaxed">
                    {f.body}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Bottom — testimonial / footer */}
        <div className="relative flex items-center justify-between gap-4">
          <p className="text-xs text-white/55 font-medium">
            © {new Date().getFullYear()} SecureStore. All rights reserved.
          </p>
          <div className="flex items-center gap-3 text-xs text-white/65">
            <span className="hover:text-white/90 transition-colors cursor-pointer">
              Privacy
            </span>
            <span className="w-1 h-1 rounded-full bg-white/30" />
            <span className="hover:text-white/90 transition-colors cursor-pointer">
              Terms
            </span>
          </div>
        </div>
      </section>
    </div>
  );
};
