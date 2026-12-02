"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Modal, getDefaultZIndex } from "@mantine/core";
import { useReducedMotion } from "@mantine/hooks";

import { Button } from "../ui/mantine/button";
import { endServerSession, useAuth } from "../../contexts/auth-context";
import { TOKEN_STORAGE_KEY, leaveForSignIn } from "../../lib/axios-config";
import { watchIdle } from "../../lib/idle";
import {
  IDLE_WARNING_MS,
  idleTimeoutMinutes,
  signInUrl,
} from "../../lib/session";

const RING_RADIUS = 26;
const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? "" : "s"}`;

/**
 * Watches for idleness only while someone is signed in, on every page, so
 * time spent on a public page (the landing page) counts as activity too
 * rather than as idle time waiting to sign them out on their way back in.
 */
export const IdleSignOutGate = () => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <IdleSignOut /> : null;
};

/**
 * Signs an idle session out (R-26; the lengths are D-18's, in lib/session).
 * Input in any tab keeps every tab signed in. A minute before the end, a
 * warning counts down; input outside it, or in another tab, dismisses it.
 */
export const IdleSignOut = () => {
  const { user, logout } = useAuth();
  const router = useRouter();
  const reduceMotion = useReducedMotion();
  const minutes = idleTimeoutMinutes(user);
  // While the warning is up: when the session ends.
  const [endsAt, setEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  // "Stay signed in", wired up while the session is watched.
  const stay = useRef(() => {});

  useEffect(() => {
    const watch = watchIdle({
      limitMs: minutes * 60_000,
      inWarning: (target) =>
        target instanceof Node && Boolean(panel.current?.contains(target)),
      onWarning: (end) => {
        if (end !== null) setNow(Date.now());
        setEndsAt(end);
      },
      onIdle: () => {
        // Best effort, with the session's own token; it never holds up
        // leaving.
        endServerSession(localStorage.getItem(TOKEN_STORAGE_KEY));
        const { pathname, search } = window.location;
        leaveForSignIn(
          signInUrl({
            reason: "idle",
            idleMinutes: minutes,
            next: `${pathname}${search}`,
          }),
        );
      },
    });
    stay.current = watch.stay;
    return () => {
      watch.stop();
      stay.current = () => {};
      setEndsAt(null);
    };
  }, [minutes]);

  // The live countdown.
  useEffect(() => {
    if (endsAt === null) return;
    const tick = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(tick);
  }, [endsAt]);

  const secondsLeft =
    endsAt === null ? 0 : Math.max(0, Math.ceil((endsAt - now) / 1_000));
  const shareLeft = secondsLeft / (IDLE_WARNING_MS / 1_000);

  const signOutNow = () => {
    logout();
    router.push("/sign-in");
  };

  return (
    <Modal
      opened={endsAt !== null}
      onClose={() => stay.current()}
      withCloseButton={false}
      centered
      size="sm"
      radius="lg"
      padding={0}
      zIndex={getDefaultZIndex("max")}
      transitionProps={reduceMotion ? { duration: 0 } : undefined}
    >
      <div
        ref={panel}
        className="flex flex-col items-center gap-5 p-6 text-center"
      >
        <div className="relative h-16 w-16">
          <svg viewBox="0 0 64 64" className="h-16 w-16 -rotate-90" aria-hidden>
            <circle
              cx="32"
              cy="32"
              r={RING_RADIUS}
              fill="none"
              strokeWidth={5}
              className="stroke-brand-100"
            />
            <circle
              cx="32"
              cy="32"
              r={RING_RADIUS}
              fill="none"
              strokeWidth={5}
              strokeLinecap="round"
              strokeDasharray={RING_LENGTH}
              strokeDashoffset={RING_LENGTH * (1 - shareLeft)}
              className="stroke-brand-600 transition-[stroke-dashoffset] duration-1000 ease-linear motion-reduce:transition-none"
            />
          </svg>
          <span
            aria-hidden
            className="absolute inset-0 flex items-center justify-center text-lg font-semibold tabular-nums text-gray-900"
          >
            {secondsLeft}
          </span>
        </div>

        <div className="flex flex-col gap-1.5">
          <Modal.Title>Are you still there?</Modal.Title>
          <p className="text-sm leading-relaxed text-gray-500">
            You&apos;ll be signed out in{" "}
            <span className="font-medium tabular-nums text-gray-900">
              {plural(secondsLeft, "second")}
            </span>
            . To keep your account safe, we sign you out after{" "}
            {plural(minutes, "minute")} without activity.
          </p>
        </div>

        {/* Stacked on phones, "Stay signed in" on top. */}
        <div className="flex w-full flex-col-reverse gap-2 sm:grid sm:grid-cols-2">
          <Button variant="default" fullWidth onClick={signOutNow}>
            Sign out
          </Button>
          <Button
            variant="primary"
            fullWidth
            data-autofocus
            onClick={() => stay.current()}
          >
            Stay signed in
          </Button>
        </div>
      </div>
    </Modal>
  );
};
