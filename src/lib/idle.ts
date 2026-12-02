import {
  LAST_ACTIVITY_STORAGE_KEY,
  readLastActivity,
  writeLastActivity,
} from "./axios-config";
import { IDLE_WARNING_MS } from "./session";

/**
 * Real input only: polling, re-renders and programmatic focus never count.
 * Scrolling counts through the wheel, touch and keys behind it, since a
 * `scroll` event also fires when content shifts on its own.
 */
const INPUT_EVENTS = [
  "pointerdown",
  "pointermove",
  "keydown",
  "wheel",
  "touchstart",
] as const;

/** Input is written at most this often: each write wakes every other tab. */
const WRITE_EVERY_MS = 5_000;

type IdleWatch = {
  /** How long the session may sit idle. */
  limitMs: number;
  /** True for input inside the warning, which only its buttons answer. */
  inWarning: (target: EventTarget | null) => boolean;
  /** When the session ends, while the warning should show; else null. */
  onWarning: (endsAt: number | null) => void;
  /** The session has sat idle for `limitMs`. */
  onIdle: () => void;
};

/**
 * Watches for an idle session (R-26) until `stop`. The last input time is
 * shared through localStorage, so input in any tab keeps every tab signed
 * in. `stay` counts as input, for the warning's "Stay signed in".
 */
export const watchIdle = ({
  limitMs,
  inWarning,
  onWarning,
  onIdle,
}: IdleWatch) => {
  let timer: number | undefined;
  let warning = false;
  let lastWrite = 0;
  let pointerAt = "";

  // From the shared time: idle, warn or neither, and when to look again.
  const check = () => {
    window.clearTimeout(timer);
    let last = readLastActivity();
    if (last === null) {
      // A session from before idle tracking starts its clock now.
      last = Date.now();
      writeLastActivity(last);
    }
    const now = Date.now();
    const end = last + limitMs;
    if (now >= end) {
      stop();
      onIdle();
      return;
    }
    warning = now >= end - IDLE_WARNING_MS;
    onWarning(warning ? end : null);
    timer = window.setTimeout(
      check,
      (warning ? end : end - IDLE_WARNING_MS) - now,
    );
  };

  const stay = () => {
    const last = readLastActivity();
    const now = Date.now();
    // Input can't revive a session that has already sat idle too long
    // (a background tab's timers can run late).
    if (last !== null && now >= last + limitMs) {
      check();
      return;
    }
    lastWrite = now;
    writeLastActivity(now);
    check();
  };

  const onInput = (e: Event) => {
    if (!e.isTrusted) return;
    if (e.type === "focus" && e.target !== window) return;
    if (e.type === "pointermove") {
      // Only a pointer that moved: the page shifting under a still one
      // isn't input.
      const { screenX, screenY } = e as PointerEvent;
      const at = `${screenX},${screenY}`;
      if (at === pointerAt) return;
      pointerAt = at;
    }
    if (warning) {
      // The warning's buttons answer it; heading for them isn't an answer.
      if (e.type === "pointermove" || inWarning(e.target)) return;
    } else if (Date.now() - lastWrite < WRITE_EVERY_MS) {
      return;
    }
    stay();
  };

  const onStorage = (e: StorageEvent) => {
    if (e.key === LAST_ACTIVITY_STORAGE_KEY || e.key === null) check();
  };
  const onVisible = () => {
    if (document.visibilityState === "visible") check();
  };

  const options = { capture: true, passive: true };
  const stop = () => {
    window.clearTimeout(timer);
    INPUT_EVENTS.forEach((type) =>
      window.removeEventListener(type, onInput, options),
    );
    window.removeEventListener("focus", onInput);
    window.removeEventListener("storage", onStorage);
    document.removeEventListener("visibilitychange", onVisible);
  };

  INPUT_EVENTS.forEach((type) =>
    window.addEventListener(type, onInput, options),
  );
  window.addEventListener("focus", onInput);
  window.addEventListener("storage", onStorage);
  document.addEventListener("visibilitychange", onVisible);
  check();
  return { stay, stop };
};
