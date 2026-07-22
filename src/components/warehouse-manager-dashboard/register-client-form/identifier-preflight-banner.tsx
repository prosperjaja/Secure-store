"use client";

import { useEffect, useState } from "react";
import { Loader } from "@mantine/core";
import { ArrowRight2, Buildings2, Danger } from "iconsax-reactjs";

import {
  IdentifierKind,
  IdentifierPreflight,
} from "../../../hooks/wm/use-identifier-preflight";

interface Props {
  state: IdentifierPreflight | null;
  /** Route into the attach flow with the identifier pre-filled. */
  onAttach: (identifier: string, kind: IdentifierKind) => void;
  /** Open the existing client's detail page. */
  onViewProfile: (clientId: string) => void;
}

/**
 * Renders the outcome of the pre-flight NIN/BVN lookup right under the
 * identifier fields:
 *   - loading  → subtle "checking…" line
 *   - in-scope → blocking red card (the person is already in this
 *                warehouse; the form's Continue is disabled by the parent)
 *   - elsewhere → informational purple card offering the attach shortcut,
 *                 dismissible via "Register anyway"
 *   - nobody   → nothing
 */
export const IdentifierPreflightBanner = ({
  state,
  onAttach,
  onViewProfile,
}: Props) => {
  const [dismissed, setDismissed] = useState(false);

  // Reset the "Register anyway" dismissal whenever the looked-up value
  // changes, so a fresh identifier always re-surfaces its hint.
  useEffect(() => setDismissed(false), [state?.identifier]);

  if (!state) return null;

  if (state.loading) {
    return (
      <div className="flex items-center gap-2 text-xs font-medium text-[#667085]">
        <Loader size="xs" color="#7a4cff" />
        Checking if this {state.kind} is already registered…
      </div>
    );
  }

  const r = state.result;
  if (!r || !r.identity) return null;

  // Case 2 — already in this WM's scope → block the form.
  if (r.existsInScope) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-[#FDA29B] bg-[#FEF3F2] p-3.5">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#FDA29B] flex-shrink-0">
          <Danger size={16} color="#D92D20" variant="Bold" />
        </span>
        <div className="flex flex-col gap-1.5 min-w-0">
          <p className="text-sm text-[#912018] leading-relaxed">
            <span className="font-semibold text-[#7A271A]">
              {r.identity.name}
            </span>{" "}
            is already registered in your warehouse as{" "}
            <span className="font-mono font-semibold text-[#7A271A]">
              {r.identity.clientCode}
            </span>
            .
          </p>
          <button
            type="button"
            onClick={() => r.identity && onViewProfile(r.identity.id)}
            className="inline-flex items-center gap-1 self-start text-xs font-semibold text-[#B42318] hover:underline cursor-pointer"
          >
            View their profile
            <ArrowRight2 size={12} color="#B42318" />
          </button>
        </div>
      </div>
    );
  }

  // Case 3 — registered elsewhere in the tenant → offer the attach shortcut.
  if (r.existsElsewhere && r.canAttach && !dismissed) {
    return (
      <div className="flex items-start gap-3 rounded-xl border border-[#E0DDFF] bg-[radial-gradient(120%_120%_at_100%_0%,#F4F3FF_0%,#FFFFFF_60%)] p-3.5">
        <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-white border border-[#E0DDFF] flex-shrink-0">
          <Buildings2 size={16} color="#5925DC" variant="Bold" />
        </span>
        <div className="flex flex-col gap-2 min-w-0">
          <p className="text-sm text-[#344054] leading-relaxed">
            <span className="font-semibold text-[#101828]">
              {r.identity.name}
            </span>{" "}
            is already registered in your organisation as{" "}
            <span className="font-mono font-semibold text-[#5925DC]">
              {r.identity.clientCode}
            </span>
            .
            {r.presentInOtherWarehouses > 0 ? (
              <>
                {" "}
                They&apos;re at {r.presentInOtherWarehouses} other warehouse
                {r.presentInOtherWarehouses === 1 ? "" : "s"} but not yours.
              </>
            ) : (
              <> They&apos;re just not attached to your warehouse yet.</>
            )}
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => onAttach(state.identifier, state.kind)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-gradient-to-br from-[#3850d9] to-[#6d2ee8] rounded-lg shadow-[0_4px_12px_-4px_rgba(74,58,255,0.45)] hover:opacity-95 cursor-pointer"
            >
              Attach them to my warehouse
            </button>
            <button
              type="button"
              onClick={() => setDismissed(true)}
              className="px-3 py-1.5 text-xs font-semibold text-[#667085] hover:text-[#344054] rounded-lg hover:bg-[#F2F4F7] cursor-pointer"
            >
              Register anyway
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
