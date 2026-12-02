"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import clsx from "clsx";

import {
  CONTACT_PATH,
  DARK_TOP_PATHS,
  SITE_NAV,
} from "../../config/site-pages";
import { useAuth } from "../../contexts/auth-context";
import { AllBlueLogo, WhiteLogo } from "../shared/icons";
import { Arrow, Container } from "./ui";

const HEADER_HEIGHT = 64;

/** Whether the header is over a dark section (`data-header="dark"`), so
 *  it turns light-on-dark to match. */
const useOnDark = (pathname: string) => {
  const [onDark, setOnDark] = useState(DARK_TOP_PATHS.includes(pathname));

  // Before paint, so arriving on a dark page never flashes a white header.
  useLayoutEffect(() => {
    const dark = Array.from(
      document.querySelectorAll<HTMLElement>('[data-header="dark"]'),
    );
    if (!dark.length) {
      setOnDark(false);
      return;
    }
    // What's under the middle of the header decides.
    const line = HEADER_HEIGHT / 2;
    const check = () =>
      setOnDark(
        dark.some((section) => {
          const box = section.getBoundingClientRect();
          return box.top <= line && box.bottom > line;
        }),
      );
    check();
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [pathname]);

  return onDark;
};

type Pill = { x: number; w: number; shown: boolean; glide: boolean };

/** Where a menu item sits in the capsule, if it's there. */
const measure = (list: HTMLElement, href: string | null) => {
  const link = href
    ? list.querySelector<HTMLElement>(`[data-nav="${href}"]`)
    : null;
  return link ? { x: link.offsetLeft, w: link.offsetWidth } : null;
};

/**
 * The menu as one capsule. A highlight rests on the page you're on and
 * glides to whichever item the pointer or the keyboard is on.
 */
const NavCapsule = ({ pathname, dark }: { pathname: string; dark: boolean }) => {
  const list = useRef<HTMLUListElement>(null);
  const [hovered, setHovered] = useState<string | null>(null);
  const [pill, setPill] = useState<Pill>({ x: 0, w: 0, shown: false, glide: false });
  const current = SITE_NAV.find((page) => page.href === pathname)?.href ?? null;
  const target = hovered ?? current;
  const latest = useRef(target);

  // To the new item: it glides from where it was, or fades in where it
  // lands if it wasn't showing.
  useLayoutEffect(() => {
    latest.current = target;
    const el = list.current;
    if (!el) return;
    const box = measure(el, target);
    setPill((p) =>
      box
        ? { ...box, shown: true, glide: p.shown }
        : { ...p, shown: false, glide: false },
    );
  }, [target]);

  // The web font arriving resizes the items: follow without a glide.
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      const box = measure(el, latest.current);
      if (box) setPill((p) => ({ ...p, ...box, glide: false }));
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    <nav aria-label="Main" className="hidden lg:block">
      <ul
        ref={list}
        onMouseLeave={() => setHovered(null)}
        className={clsx(
          "relative flex items-center rounded-full p-1 ring-1 ring-inset transition-colors duration-300",
          dark
            ? "bg-white/[0.05] ring-white/[0.12] backdrop-blur-md"
            : "bg-gray-100/70 ring-gray-200/70",
        )}
      >
        <li
          aria-hidden
          className={clsx(
            "pointer-events-none absolute inset-y-1 left-0 rounded-full",
            pill.glide
              ? "transition-[transform,width,opacity,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
              : "transition-[opacity,background-color] duration-200",
            pill.shown ? "opacity-100" : "opacity-0",
            dark
              ? "bg-white/[0.14] ring-1 ring-inset ring-white/[0.08]"
              : "bg-white shadow-[0_1px_3px_rgba(16,24,20,0.08),0_1px_2px_rgba(16,24,20,0.04)] ring-1 ring-gray-200/80",
          )}
          style={{ transform: `translateX(${pill.x}px)`, width: pill.w }}
        />
        {SITE_NAV.map((page) => {
          const lit = page.href === target;
          return (
            <li key={page.href}>
              <Link
                href={page.href}
                data-nav={page.href}
                aria-current={page.href === current ? "page" : undefined}
                onMouseEnter={() => setHovered(page.href)}
                onFocus={() => setHovered(page.href)}
                onBlur={() => setHovered(null)}
                className={clsx(
                  "relative z-10 block rounded-full px-4 py-1.5 text-[14px] font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2",
                  dark
                    ? clsx(
                        "focus-visible:outline-white",
                        lit ? "text-white" : "text-white/70 hover:text-white",
                      )
                    : clsx(
                        "focus-visible:outline-brand-600",
                        lit ? "text-gray-900" : "text-gray-500 hover:text-gray-900",
                      ),
                )}
              >
                {page.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

/** Sign in, or back into the app for someone already signed in. While the
 *  session is read, the signed-out links hold the space, unseen. */
const AccountLinks = ({ onDark }: { onDark: boolean }) => {
  const { isAuthenticated, isLoading } = useAuth();
  const signedIn = !isLoading && isAuthenticated;
  return (
    <div className={clsx("flex items-center gap-1.5", isLoading && "invisible")}>
      <Link
        href={signedIn ? CONTACT_PATH : "/sign-in"}
        className={clsx(
          "inline-flex h-9 items-center rounded-full px-4 text-[14px] font-medium transition-colors",
          onDark
            ? "text-white/80 hover:bg-white/10 hover:text-white"
            : "text-gray-600 hover:bg-gray-100 hover:text-gray-900",
        )}
      >
        {signedIn ? "Contact us" : "Sign in"}
      </Link>
      <Link
        href={signedIn ? "/dashboard" : CONTACT_PATH}
        className={clsx(
          "group inline-flex h-9 items-center gap-1.5 rounded-full pl-4 pr-3.5 text-[14px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2",
          onDark
            ? "bg-white text-brand-950 hover:bg-brand-50 focus-visible:outline-white"
            : "bg-brand-900 text-white hover:bg-brand-800 focus-visible:outline-brand-600",
        )}
      >
        {signedIn ? "Open dashboard" : "Contact us"}
        <Arrow />
      </Link>
    </div>
  );
};

/** Two bars that cross into an X. */
const MenuIcon = ({ open }: { open: boolean }) => (
  <span aria-hidden className="relative block h-4 w-5">
    {[open ? "rotate-45" : "-translate-y-[5px]", open ? "-rotate-45" : "translate-y-[5px]"].map(
      (pose, k) => (
        <span
          key={k}
          className={clsx(
            "absolute left-0 top-1/2 -mt-[0.8px] h-[1.6px] w-5 rounded-full bg-current transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]",
            pose,
          )}
        />
      ),
    )}
  </span>
);

/* A line under each page in the phone menu. */
const BLURB: Record<string, string> = {
  "/how-it-works": "From the warehouse gate to the bank",
  "/who-its-for": "Depositors, warehouses and banks",
  "/fees": "What storage costs, before you commit",
  "/security": "Controls that hold up when money moves",
  "/faq": "Questions, answered",
};

/* The curtain: it drops open, and lifts once the items have faded. */
const CURTAIN = "cubic-bezier(0.76, 0, 0.24, 1)";
const OPEN_MS = 600;
const CLOSE_DELAY_MS = 120;
const CLOSE_MS = 450;

const usePrefersReducedMotion = () => {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const read = () => setReduce(query.matches);
    read();
    query.addEventListener("change", read);
    return () => query.removeEventListener("change", read);
  }, []);
  return reduce;
};

/**
 * The phone menu: deep pine, full screen. It stays in the page while
 * closed, unseen and unreachable, so it can animate both ways.
 */
const PhoneMenu = ({
  open,
  pathname,
  onClose,
}: {
  open: boolean;
  pathname: string;
  onClose: () => void;
}) => {
  const { isAuthenticated, isLoading } = useAuth();
  const signedIn = !isLoading && isAuthenticated;
  const reduce = usePrefersReducedMotion();

  // Each piece rises in after the one before; closing, they all go at once.
  const piece = (k: number) => ({
    transitionDuration: open ? "500ms" : "200ms",
    transitionDelay: open ? `${160 + k * 50}ms` : "0ms",
  });
  const pieceClass = clsx(
    "transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
    open ? "translate-y-0 opacity-100" : "translate-y-5 opacity-0",
  );

  return (
    <div
      id="site-menu"
      inert={!open}
      aria-hidden={!open}
      className="fixed inset-x-0 bottom-0 top-16 z-30 overflow-y-auto bg-brand-950 text-white lg:hidden"
      style={{
        clipPath: open ? "inset(0 0 0 0)" : "inset(0 0 100% 0)",
        visibility: open ? "visible" : "hidden",
        transition: reduce
          ? "none"
          : open
            ? `clip-path ${OPEN_MS}ms ${CURTAIN}, visibility 0s`
            : `clip-path ${CLOSE_MS}ms ${CURTAIN} ${CLOSE_DELAY_MS}ms, visibility 0s linear ${CLOSE_DELAY_MS + CLOSE_MS}ms`,
      }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 [background-image:linear-gradient(to_right,rgba(255,255,255,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.05)_1px,transparent_1px)] [background-position:center_top] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_90%_55%_at_100%_0%,#000_10%,transparent_100%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -bottom-48 -left-40 size-[460px] rounded-full bg-[radial-gradient(closest-side,rgba(42,138,112,0.35),transparent)]"
      />

      <Container className="relative flex min-h-full flex-col pb-8 pt-3">
        <nav aria-label="Menu" className="flex flex-1 flex-col">
          <ul className="flex flex-col">
            {SITE_NAV.map((page, k) => {
              const current = pathname === page.href;
              return (
                <li
                  key={page.href}
                  className={clsx("border-b border-white/[0.08]", pieceClass)}
                  style={piece(k)}
                >
                  <Link
                    href={page.href}
                    onClick={onClose}
                    aria-current={current ? "page" : undefined}
                    className="group flex items-center gap-4 py-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    <span className="w-5 shrink-0 self-start pt-2.5 font-mono text-[11px] text-brand-300/70">
                      {String(k + 1).padStart(2, "0")}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span
                        className={clsx(
                          "flex items-center gap-2.5 text-[26px] font-semibold leading-tight tracking-[-0.03em]",
                          current ? "text-brand-300" : "text-white",
                        )}
                      >
                        {page.label}
                        {current && (
                          <span className="size-1.5 shrink-0 rounded-full bg-brand-300" />
                        )}
                      </span>
                      <span className="mt-1 block text-pretty text-[13.5px] leading-snug text-brand-100/55">
                        {BLURB[page.href]}
                      </span>
                    </span>
                    <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-white/70 ring-1 ring-inset ring-white/[0.12] transition-colors group-hover:bg-white group-hover:text-brand-950">
                      <Arrow />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div
            className={clsx("mt-auto flex flex-col gap-3 pt-10", pieceClass)}
            style={piece(SITE_NAV.length)}
          >
            <div className="grid grid-cols-2 gap-3">
              <Link
                href={CONTACT_PATH}
                onClick={onClose}
                className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white text-[15px] font-medium text-brand-950 transition-colors hover:bg-brand-50"
              >
                Contact us
                <Arrow />
              </Link>
              <Link
                href={signedIn ? "/dashboard" : "/sign-in"}
                onClick={onClose}
                className={clsx(
                  "inline-flex h-12 items-center justify-center rounded-full text-[15px] font-medium text-white ring-1 ring-inset ring-white/20 transition-colors hover:bg-white/10",
                  isLoading && "invisible",
                )}
              >
                {signedIn ? "Dashboard" : "Sign in"}
              </Link>
            </div>
            <Link
              href="/warehouse-sign-in"
              onClick={onClose}
              className="py-1 text-center text-[13px] text-brand-100/55 transition-colors hover:text-white"
            >
              Signing in at a warehouse desk?
            </Link>
          </div>
        </nav>
      </Container>
    </div>
  );
};

export const SiteHeader = () => {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // True while the menu lifts away, so the header stays dark until it's gone.
  const [closing, setClosing] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const onDark = useOnDark(pathname);
  const toggle = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);
  const menuShown = open || closing;
  // The header's menu sits on light only when no menu is showing.
  const dark = onDark && !menuShown;
  const lightOnDark = onDark || menuShown;

  // A new page closes the menu.
  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      setClosing(false);
      return;
    }
    if (!wasOpen.current) return;
    wasOpen.current = false;
    setClosing(true);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const id = window.setTimeout(
      () => setClosing(false),
      reduce ? 0 : CLOSE_DELAY_MS + CLOSE_MS,
    );
    return () => window.clearTimeout(id);
  }, [open]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // The open menu covers the page: Esc closes it (back to the button), the
  // page behind stays still, and a window grown to desktop width closes it.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    const wide = window.matchMedia("(min-width: 1024px)");
    const onWide = () => wide.matches && setOpen(false);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  return (
    <>
      <header
        className={clsx(
          "sticky top-0 z-40 border-b transition-[background-color,border-color] duration-300",
          menuShown
            ? "border-white/10 bg-brand-950"
            : onDark
              ? scrolled
                ? "border-white/10 bg-brand-950/80 backdrop-blur-md"
                : "border-transparent bg-transparent"
              : scrolled
                ? "border-gray-200/80 bg-white/90 backdrop-blur-md"
                : "border-transparent bg-white",
        )}
      >
        <Container className="flex h-16 items-center justify-between gap-6 lg:grid lg:grid-cols-[1fr_auto_1fr]">
          <Link
            href="/"
            aria-label="SecureStore home"
            className="relative -ml-1 shrink-0 justify-self-start"
          >
            <span
              className={clsx(
                "block transition-opacity duration-300",
                lightOnDark && "opacity-0",
              )}
            >
              <AllBlueLogo width="100" height="50" className="" />
            </span>
            <span
              aria-hidden
              className={clsx(
                "absolute inset-0 transition-opacity duration-300",
                lightOnDark ? "opacity-100" : "opacity-0",
              )}
            >
              <WhiteLogo width="100" height="50" />
            </span>
          </Link>

          <NavCapsule pathname={pathname} dark={dark} />

          <div className="hidden justify-self-end lg:block">
            <AccountLinks onDark={dark} />
          </div>

          <button
            ref={toggle}
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="site-menu"
            aria-label={open ? "Close menu" : "Open menu"}
            className={clsx(
              "-mr-2 inline-flex size-10 items-center justify-center rounded-full transition-colors duration-300 lg:hidden",
              lightOnDark
                ? "text-white hover:bg-white/10"
                : "text-gray-800 hover:bg-gray-100",
            )}
          >
            <MenuIcon open={open} />
          </button>
        </Container>
      </header>

      <PhoneMenu open={open} pathname={pathname} onClose={() => setOpen(false)} />
    </>
  );
};
