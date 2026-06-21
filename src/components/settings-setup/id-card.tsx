"use client";

import { QRCodeSVG } from "qrcode.react";
import { Button } from "../ui/mantine/button";
import { Printer, Sms, Call, ShieldTick } from "iconsax-reactjs";
import { motion } from "framer-motion";

import { AuthedImage } from "../shared/authed-image";

interface IdCardProps {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  clientId?: string;
  role?: string;
  validUntil?: string;
  /**
   * Real `/files/<key>` URL produced by `POST /storage/upload`. Rendered
   * via AuthedImage because the BE requires `Authorization: Bearer <jwt>`
   * on `GET /files/<key>`. Falls back to initials when null.
   */
  avatarUrl?: string | null;
}

export const IdCard = ({
  firstName = "Jeremy",
  lastName = "Ants",
  email = "jeremyants93@gmail.com",
  phone = "+234 803 456 7890",
  clientId = "CLIENT-001",
  role = "Client/Depositor",
  validUntil = "31 Dec 2024",
  avatarUrl,
}: IdCardProps) => {
  const fullName = `${firstName} ${lastName}`.trim();
  const initials =
    `${firstName.charAt(0) ?? ""}${lastName.charAt(0) ?? ""}`.toUpperCase() ||
    "•";
  const qrData = JSON.stringify({
    id: clientId,
    name: fullName,
    email: email,
    phone: phone,
  });

  const handlePrint = () => {
    // Narrow the print scope to the ID card via the body-class flag
    // observed by globals.css's `body.printing-id-card` rules. The class
    // is removed in the matching afterprint listener — Chrome/Edge fire
    // it reliably; Safari occasionally skips, so we also clear on a
    // short timer as a safety net.
    if (typeof document === "undefined") return;
    document.body.classList.add("printing-id-card");
    const cleanup = () => {
      document.body.classList.remove("printing-id-card");
      window.removeEventListener("afterprint", cleanup);
    };
    window.addEventListener("afterprint", cleanup, { once: true });
    window.setTimeout(cleanup, 5_000);
    window.print();
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-base font-bold tracking-tight text-[#101828]">
          ID Card
        </h2>
        <Button
          variant="primary"
          leftSection={<Printer size={16} color="#fff" />}
          onClick={handlePrint}
          classNames={{
            root: "!rounded-lg !bg-gradient-to-br !from-[#3850d9] !to-[#6d2ee8] hover:!opacity-95 !px-4 !text-white !shadow-[0_6px_18px_-6px_rgba(74,58,255,0.5)] !border-0",
          }}
        >
          Print ID Card
        </Button>
      </div>

      {/* ID Card — `data-print-scope="id-card"` is the hook the
          @media print rules in globals.css narrow the printout to.
          Browsers strip out everything else on the page when
          body.printing-id-card is set during handlePrint. */}
      <motion.div
        data-print-scope="id-card"
        initial={{ opacity: 0, y: 8, rotateX: -4 }}
        animate={{ opacity: 1, y: 0, rotateX: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        whileHover={{ y: -2 }}
        className="relative overflow-hidden rounded-2xl p-5 max-w-md text-white shadow-[0_24px_60px_-20px_rgba(40,30,160,0.55)] print:!w-full print:!max-w-none print:!shadow-none"
        style={{
          backgroundImage:
            "radial-gradient(at 18% 18%, rgba(123,76,255,0.85) 0%, transparent 50%), radial-gradient(at 82% 82%, rgba(56,80,217,0.85) 0%, transparent 50%), linear-gradient(135deg, #0E1C43 0%, #1d1f5e 50%, #2d2b85 100%)",
        }}
      >
        {/* Decorative orbs */}
        <div className="pointer-events-none absolute -top-20 -right-12 w-64 h-64 rounded-full bg-[#7a4cff]/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-20 -left-10 w-56 h-56 rounded-full bg-[#3850d9]/30 blur-3xl" />

        {/* Subtle grid texture */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
            backgroundSize: "28px 28px",
          }}
        />

        {/* Holographic shine sweep */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-30 mix-blend-screen"
          style={{
            backgroundImage:
              "linear-gradient(115deg, transparent 30%, rgba(255,255,255,0.18) 45%, rgba(255,255,255,0.32) 50%, rgba(255,255,255,0.18) 55%, transparent 70%)",
            backgroundSize: "200% 100%",
            backgroundPosition: "100% 0",
          }}
        />

        {/* Header logo + brand */}
        <div className="relative flex items-center justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <div className="bg-white rounded-xl p-2 flex items-center justify-center shadow-[0_4px_12px_-4px_rgba(0,0,0,0.25)]">
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <defs>
                  <linearGradient
                    id="ssLogoGrad"
                    x1="0"
                    y1="0"
                    x2="24"
                    y2="24"
                    gradientUnits="userSpaceOnUse"
                  >
                    <stop offset="0" stopColor="#3850d9" />
                    <stop offset="1" stopColor="#7a4cff" />
                  </linearGradient>
                </defs>
                <path
                  d="M12 2L2 7L12 12L22 7L12 2Z"
                  fill="url(#ssLogoGrad)"
                  stroke="url(#ssLogoGrad)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M2 17L12 22L22 17"
                  stroke="url(#ssLogoGrad)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M2 12L12 17L22 12"
                  stroke="url(#ssLogoGrad)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>
            <div className="flex flex-col">
              <span className="text-white text-base font-bold leading-4 tracking-tight">
                Secure
              </span>
              <span className="text-white text-base font-bold leading-4 tracking-tight">
                Store
              </span>
            </div>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.14em] bg-white/10 border border-white/20 backdrop-blur px-2.5 py-1 rounded-full text-white/95">
            <ShieldTick size={12} color="#fff" variant="Bold" />
            Verified
          </span>
        </div>

        {/* User Info */}
        <div className="relative flex items-start gap-4 mb-5">
          {avatarUrl ? (
            <AuthedImage
              src={avatarUrl}
              alt={fullName}
              className="w-[72px] h-[72px] rounded-full object-cover border-[3px] border-white shadow-[0_8px_24px_-8px_rgba(0,0,0,0.35)] bg-white/20"
              fallback={
                <span className="text-xl font-bold tracking-tight text-white">
                  {initials}
                </span>
              }
            />
          ) : (
            <span
              aria-label={fullName}
              className="inline-flex items-center justify-center w-[72px] h-[72px] rounded-full border-[3px] border-white shadow-[0_8px_24px_-8px_rgba(0,0,0,0.35)] bg-gradient-to-br from-white/25 to-white/10 backdrop-blur text-xl font-bold tracking-tight text-white"
            >
              {initials}
            </span>
          )}
          <div className="flex-1 flex flex-col gap-0.5 pt-1">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/70">
              Card holder
            </span>
            <h3 className="text-xl font-bold tracking-tight text-white leading-tight">
              {fullName}
            </h3>
            <p className="text-xs text-white/80 font-medium">{role}</p>
            <p className="text-[11px] text-white/70 font-mono mt-0.5 tracking-wider">
              {clientId}
            </p>
          </div>
        </div>

        {/* Contact Info */}
        <div className="relative bg-white/10 backdrop-blur-md border border-white/15 rounded-xl p-3 mb-4 flex flex-col gap-2">
          <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/70">
            Contact
          </span>
          <div className="flex items-center gap-2">
            <Call size={14} color="#fff" variant="Bold" />
            <span className="text-xs text-white font-medium tabular-nums">
              {phone}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Sms size={14} color="#fff" variant="Bold" />
            <span className="text-xs text-white font-medium break-all">
              {email}
            </span>
          </div>
        </div>

        {/* QR Code and Valid Until */}
        <div className="relative flex items-end justify-between">
          <div className="flex flex-col gap-0.5">
            <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-white/70">
              Valid Until
            </span>
            <span className="text-sm font-bold tracking-tight text-white">
              {validUntil}
            </span>
          </div>
          <div className="bg-white p-1.5 rounded-lg shadow-[0_8px_22px_-8px_rgba(0,0,0,0.4)]">
            <QRCodeSVG value={qrData} size={68} />
          </div>
        </div>
      </motion.div>

      {/* ID Card Information */}
      <div className="relative bg-white border border-gray-100 rounded-2xl p-5 flex flex-col gap-4 shadow-[0_1px_2px_rgba(16,24,40,0.04)] overflow-hidden">
        <span
          aria-hidden
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#3850d9] via-[#7a4cff] to-[#3850d9] opacity-60"
        />

        <h3 className="text-base font-bold tracking-tight text-[#101828]">
          ID Card information
        </h3>
        <p className="text-sm text-[#475467] leading-relaxed">
          Your ID contains a QR code that can be scanned to verify your identity
          and access your account details. Present the card when visiting
          warehouses for quick processing.
        </p>

        <div className="pt-3 border-t border-dashed border-gray-200">
          <h4 className="text-[11px] font-bold text-[#475467] uppercase tracking-wider mb-2">
            Usage instructions
          </h4>
          <ul className="flex flex-col gap-2 text-sm text-[#475467]">
            {[
              "Print your ID card on thick paper or laminate it for durability",
              "Present this card when depositing or withdrawing commodities",
              "Keep your ID card secure to prevent unauthorized access",
              "Report lost or stolen cards immediately",
            ].map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 inline-flex w-1.5 h-1.5 rounded-full bg-gradient-to-br from-[#3850d9] to-[#7a4cff] flex-shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="pt-3 border-t border-dashed border-gray-200">
          <p className="text-sm text-[#475467]">
            Need a replacement card?{" "}
            <button className="text-[#3850d9] font-semibold hover:underline cursor-pointer">
              Contact Support
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
