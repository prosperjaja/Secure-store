"use client";

import { QRCodeSVG } from "qrcode.react";
import { Button } from "../ui/mantine/button";
import { Printer, Sms, Call } from "iconsax-reactjs";

import { AuthedImage } from "../shared/authed-image";
import { WhiteLogo } from "../shared/icons";
import { Card } from "../ui/page";
import { gray } from "../ui/tokens";

interface IdCardProps {
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  /** The client's code; the card shows no code (and no QR) without one. */
  clientCode?: string | null;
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
  firstName = "",
  lastName = "",
  email = "",
  phone = "—",
  clientCode,
  role = "",
  validUntil = "—",
  avatarUrl,
}: IdCardProps) => {
  const fullName = `${firstName} ${lastName}`.trim();
  const initials =
    `${firstName.charAt(0) ?? ""}${lastName.charAt(0) ?? ""}`.toUpperCase() ||
    "•";
  // Only the code: nothing personal, and nothing that claims to prove who
  // holds the card. A desk scanner can type it into the client search.
  const qrData = clientCode ?? null;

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
    <Card
      title="ID card"
      description="Your depositor card for the warehouse desk."
      actions={
        <Button
          variant="default"
          size="sm"
          leftSection={<Printer size={16} color="currentColor" />}
          onClick={handlePrint}
        >
          Print ID card
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,340px)_minmax(0,1fr)] md:items-start">
        {/* The printable card. `data-print-scope="id-card"` is the hook the
            @media print rules in globals.css narrow the printout to. */}
        <div
          data-print-scope="id-card"
          className="w-full max-w-[340px] overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm print:!shadow-none"
        >
          <div className="flex items-center justify-between gap-3 bg-brand-800 px-4 py-1">
            <span className="-ml-1 inline-flex overflow-hidden">
              <WhiteLogo width="80" height="40" />
            </span>
          </div>

          <div className="flex flex-col gap-4 p-4">
            <div className="flex items-center gap-3">
              {avatarUrl ? (
                <AuthedImage
                  src={avatarUrl}
                  alt={fullName}
                  className="h-14 w-14 shrink-0 rounded-full border border-gray-200 bg-gray-100 object-cover"
                  fallback={
                    <span className="text-base font-semibold text-brand-700">
                      {initials}
                    </span>
                  }
                />
              ) : (
                <span
                  aria-label={fullName}
                  className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-brand-50 text-base font-semibold text-brand-700"
                >
                  {initials}
                </span>
              )}
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-base font-semibold text-gray-900">
                  {fullName || "—"}
                </span>
                <span className="text-sm text-gray-500">{role}</span>
                {clientCode && (
                  <span className="truncate font-mono text-xs text-gray-500">
                    {clientCode}
                  </span>
                )}
              </div>
            </div>

            <dl className="flex flex-col gap-1.5 border-t border-gray-100 pt-3 text-sm">
              <div className="flex items-center gap-2 text-gray-700">
                <Call size={14} color={gray[400]} className="shrink-0" />
                <dt className="sr-only">Phone</dt>
                <dd className="tabular-nums">{phone}</dd>
              </div>
              <div className="flex items-center gap-2 text-gray-700">
                <Sms size={14} color={gray[400]} className="shrink-0" />
                <dt className="sr-only">Email</dt>
                <dd className="min-w-0 break-all">{email || "—"}</dd>
              </div>
            </dl>

            <div className="flex items-end justify-between gap-3 border-t border-gray-100 pt-3">
              {/* Only shown when the backend supplies an expiry; a printed
                  card must never carry an invented date. */}
              {validUntil && validUntil !== "—" ? (
                <div className="flex flex-col gap-0.5">
                  <span className="text-xs text-gray-500">Valid until</span>
                  <span className="text-sm font-medium text-gray-900">
                    {validUntil}
                  </span>
                </div>
              ) : (
                <span className="text-xs text-gray-500">
                  {clientCode ? "Your client code" : "SecureStore depositor"}
                </span>
              )}
              {qrData && (
                <div className="rounded-md border border-gray-200 bg-white p-1.5">
                  <QRCodeSVG value={qrData} size={64} fgColor={gray[900]} />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-4 text-sm text-gray-600">
          <p>
            Show this card at the warehouse desk so staff can find your account
            quickly. The desk still checks your identity as usual.
          </p>
          <div className="flex flex-col gap-2">
            <h3 className="text-sm font-medium text-gray-900">How to use it</h3>
            <ul className="flex flex-col gap-1.5">
              {[
                "Print it on thick paper or laminate it for durability",
                "Present it when depositing or withdrawing commodities",
                "Keep it secure to prevent unauthorised access",
                "Report a lost or stolen card to support straight away",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gray-400" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="text-gray-500">
            Need a replacement card? Contact support.
          </p>
        </div>
      </div>
    </Card>
  );
};
