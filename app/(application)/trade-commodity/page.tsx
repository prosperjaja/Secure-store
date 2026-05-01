"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft, Shop } from "iconsax-reactjs";
import { motion } from "framer-motion";

import { TradeCommoditySetup } from "@/src/components/trade-commodity/trade-commodity-setup";

const ease: [number, number, number, number] = [0.22, 1, 0.36, 1];

const TradeCommodityPage = () => {
  const router = useRouter();

  return (
    <div className="relative flex-1 flex flex-col overflow-auto">
      {/* Decorative backdrop */}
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
        <div className="absolute -top-40 right-0 w-[460px] h-[460px] rounded-full bg-gradient-to-br from-[#7a4cff]/12 via-[#7a4cff]/6 to-transparent blur-3xl" />
        <div className="absolute -bottom-40 left-1/3 w-[480px] h-[480px] rounded-full bg-gradient-to-tr from-[#3850d9]/12 via-[#3850d9]/6 to-transparent blur-3xl" />
      </div>

      {/* Compact gradient hero */}
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease }}
        className="relative overflow-hidden m-6 mb-0 rounded-2xl p-5 text-white shadow-[0_14px_38px_-18px_rgba(40,30,160,0.45)] z-10"
        style={{
          backgroundImage:
            "radial-gradient(at 12% 28%, rgba(123,76,255,0.7) 0%, transparent 55%), radial-gradient(at 88% 72%, rgba(56,80,217,0.7) 0%, transparent 55%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
        }}
      >
        <div className="pointer-events-none absolute -top-20 -right-12 w-56 h-56 rounded-full bg-[#7a4cff]/30 blur-3xl" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />

        <div className="relative flex items-center gap-3">
          <button
            onClick={() => router.back()}
            aria-label="Go back"
            className="p-2 rounded-xl bg-white/10 border border-white/15 backdrop-blur hover:bg-white/20 transition-colors cursor-pointer"
          >
            <ArrowLeft size={18} color="#fff" />
          </button>
          <span className="inline-flex items-center justify-center w-10 h-10 rounded-xl bg-white/15 border border-white/20 backdrop-blur">
            <Shop size={20} color="#fff" variant="Bold" />
          </span>
          <div className="flex flex-col gap-1">
            <span className="inline-flex items-center self-start gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2.5 py-0.5 rounded-full text-white/95">
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-emerald-300" />
              </span>
              Exchange live
            </span>
            <h1 className="text-xl md:text-2xl font-bold tracking-tight">
              Trade your commodity
            </h1>
            <p className="text-xs text-white/75 max-w-2xl">
              List your warehouse receipts on the exchange. Once listed, the
              receipt is locked under a temporary lien until the trade is
              settled or cancelled.
            </p>
          </div>
        </div>
      </motion.section>

      <div className="relative flex-1 overflow-auto z-10">
        <TradeCommoditySetup />
      </div>
    </div>
  );
};

export default TradeCommodityPage;
