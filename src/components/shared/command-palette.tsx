"use client";

import clsx from "clsx";
import { Modal } from "@mantine/core";
import {
  ArrowSwapHorizontal,
  LogoutCurve,
  SearchNormal1,
} from "iconsax-reactjs";
import { useRouter } from "next/navigation";
import {
  KeyboardEvent as ReactKeyboardEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";

import { Command, commandsForRole } from "../../config/commands";
import { useAuth } from "../../contexts/auth-context";
import { getRoleDisplayName } from "../../types/auth";
import { useDrawerContext } from "../providers/drawer-provider";
import { brand, gray } from "../ui/tokens";
import { useRoleSwitch } from "./role-switcher";

type Entry = Omit<Command, "group" | "href"> & {
  group: Command["group"] | "Account";
  run: () => void;
};

const GROUP_ORDER: Entry["group"][] = ["Actions", "Go to", "Settings", "Account"];

/** Higher is better; 0 means no match. Label prefixes beat word prefixes
 *  beat anything else. */
const score = (entry: Entry, q: string) => {
  const label = entry.label.toLowerCase();
  if (label.startsWith(q)) return 4;
  if (label.split(/\s+/).some((w) => w.startsWith(q))) return 3;
  if (label.includes(q)) return 2;
  const extra =
    `${entry.group} ${entry.hint ?? ""} ${entry.keywords ?? ""}`.toLowerCase();
  return extra.includes(q) ? 1 : 0;
};

const isTyping = (target: EventTarget | null) => {
  const el = target as HTMLElement | null;
  return Boolean(
    el &&
      (el.isContentEditable ||
        ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName)),
  );
};

const Kbd = ({ children }: { children: React.ReactNode }) => (
  <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded-md border border-gray-200 bg-gray-50 px-1 font-sans text-[11px] font-medium text-gray-500">
    {children}
  </kbd>
);

/**
 * Jump anywhere, or start a task, from the keyboard: ⌘K (Ctrl K) or "/".
 * Offers the role's pages, its everyday actions, settings, and role
 * switching, filtered as you type. Stays shut while a drawer is open, so
 * it can't navigate away from a half-filled form.
 */
export const CommandPalette = () => {
  const router = useRouter();
  const { user, logout } = useAuth();
  const { roles, switchTo } = useRoleSwitch();
  const { drawerState } = useDrawerContext();
  const [opened, setOpened] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const [mac, setMac] = useState(true);
  const listId = useId();
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMac(/Mac|iPhone|iPad/i.test(navigator.userAgent));
  }, []);

  const drawerOpen = drawerState.opened;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (drawerOpen) return;
      const combo = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k";
      const slash = e.key === "/" && !isTyping(e.target);
      if (combo || slash) {
        e.preventDefault();
        setOpened((o) => !o);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const close = () => {
    setOpened(false);
    setQuery("");
    setActive(0);
  };

  const entries = useMemo<Entry[]>(() => {
    if (!user) return [];
    const go = (href: string) => () => router.push(href);
    return [
      ...commandsForRole(user.role).map(({ href, ...c }) => ({
        ...c,
        run: go(href),
      })),
      ...roles
        .filter((r) => r !== user.role)
        .map((r) => ({
          id: `role:${r}`,
          group: "Account" as const,
          label: `Act as ${getRoleDisplayName(r)}`,
          hint: "Opens that role's dashboard",
          icon: ArrowSwapHorizontal,
          keywords: "switch role persona",
          run: () => switchTo(r),
        })),
      {
        id: "sign-out",
        group: "Account" as const,
        label: "Sign out",
        hint: "End your session on this device",
        icon: LogoutCurve,
        keywords: "log out logout exit",
        run: () => {
          logout();
          router.push("/sign-in");
        },
      },
    ];
  }, [user, roles, router, switchTo, logout]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return GROUP_ORDER.flatMap((g) => entries.filter((e) => e.group === g));
    }
    const ranked = entries
      .map((e, i) => ({ e, i, s: score(e, q) }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s || a.i - b.i);
    // Groups stay together, led by the one holding the best match, so
    // "managers" puts the Managers page above an action that only
    // mentions managers in passing.
    const best = (g: Entry["group"]) =>
      Math.max(0, ...ranked.filter((r) => r.e.group === g).map((r) => r.s));
    const groups = [...GROUP_ORDER].sort(
      (a, b) =>
        best(b) - best(a) || GROUP_ORDER.indexOf(a) - GROUP_ORDER.indexOf(b),
    );
    return groups.flatMap((g) =>
      ranked.filter((r) => r.e.group === g).map((r) => r.e),
    );
  }, [entries, query]);

  useEffect(() => setActive(0), [query]);

  // Keep the highlighted row in view as the arrows move it.
  useEffect(() => {
    listRef.current
      ?.querySelector<HTMLElement>(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const runEntry = (entry: Entry | undefined) => {
    if (!entry) return;
    close();
    entry.run();
  };

  const onInputKey = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (results.length ? (i + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) =>
        results.length ? (i - 1 + results.length) % results.length : 0,
      );
    } else if (e.key === "Enter") {
      e.preventDefault();
      runEntry(results[active]);
    }
  };

  if (!user) return null;
  const optionId = (i: number) => `${listId}-option-${i}`;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpened(true)}
        aria-label="Search or jump to"
        aria-keyshortcuts={mac ? "Meta+K" : "Control+K"}
        className="group inline-flex h-9 w-9 shrink-0 items-center justify-center gap-2 rounded-lg text-sm text-gray-500 transition-colors hover:bg-gray-100 lg:w-44 lg:justify-start lg:border lg:border-gray-200 lg:bg-gray-50/80 lg:px-2.5 lg:hover:border-gray-300 lg:hover:bg-white xl:w-56"
      >
        <SearchNormal1 size={16} color={gray[500]} className="shrink-0" />
        {/* One line at every width: an icon until there's room, then a
            label that shortens before it would wrap. */}
        <span className="hidden min-w-0 flex-1 truncate whitespace-nowrap text-left lg:inline">
          <span className="xl:hidden">Search…</span>
          <span className="hidden xl:inline">Search or jump to…</span>
        </span>
        <span className="hidden shrink-0 items-center gap-0.5 lg:inline-flex">
          <Kbd>{mac ? "⌘" : "Ctrl"}</Kbd>
          <Kbd>K</Kbd>
        </span>
      </button>

      <Modal
        opened={opened}
        onClose={close}
        withCloseButton={false}
        padding={0}
        radius="lg"
        size={560}
        yOffset="12vh"
        zIndex={500}
        transitionProps={{ transition: "pop", duration: 140 }}
        aria-label="Search or jump to"
      >
        <div className="flex items-center gap-2.5 border-b border-gray-100 px-4">
          <SearchNormal1 size={18} color={brand[600]} className="shrink-0" />
          <input
            data-autofocus
            value={query}
            onChange={(e) => setQuery(e.currentTarget.value)}
            onKeyDown={onInputKey}
            placeholder="Search pages, actions and settings"
            role="combobox"
            aria-expanded
            aria-controls={listId}
            aria-activedescendant={
              results.length ? optionId(active) : undefined
            }
            aria-autocomplete="list"
            className="h-14 min-w-0 flex-1 bg-transparent text-[15px] text-gray-900 outline-none placeholder:text-gray-400"
          />
          <Kbd>esc</Kbd>
        </div>

        <div
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="Results"
          className="max-h-[min(60vh,420px)] overflow-y-auto p-2"
        >
          {results.length === 0 ? (
            <p className="px-3 py-10 text-center text-sm text-gray-500">
              Nothing matches &ldquo;{query.trim()}&rdquo;. Try a page name,
              such as &ldquo;receipts&rdquo;.
            </p>
          ) : (
            results.map((entry, i) => {
              const firstOfGroup = i === 0 || results[i - 1].group !== entry.group;
              const Icon = entry.icon;
              const selected = i === active;
              return (
                <div key={entry.id}>
                  {firstOfGroup && (
                    <p
                      role="presentation"
                      className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-[0.1em] text-gray-400 first:pt-1"
                    >
                      {entry.group}
                    </p>
                  )}
                  <div
                    id={optionId(i)}
                    role="option"
                    aria-selected={selected}
                    data-index={i}
                    onMouseMove={() => setActive(i)}
                    onClick={() => runEntry(entry)}
                    className={clsx(
                      "flex cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 transition-colors",
                      selected ? "bg-brand-50" : "hover:bg-gray-50",
                    )}
                  >
                    <span
                      className={clsx(
                        "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                        selected ? "bg-white shadow-xs" : "bg-gray-100",
                      )}
                    >
                      {Icon && (
                        <Icon
                          size={16}
                          color={selected ? brand[700] : gray[600]}
                          variant={selected ? "Bold" : "Linear"}
                        />
                      )}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col">
                      <span className="truncate text-sm font-medium text-gray-900">
                        {entry.label}
                      </span>
                      {entry.hint && (
                        <span className="truncate text-xs text-gray-500">
                          {entry.hint}
                        </span>
                      )}
                    </span>
                    {selected && <Kbd>↵</Kbd>}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="hidden items-center gap-4 border-t border-gray-100 px-4 py-2.5 text-xs text-gray-500 sm:flex">
          <span className="inline-flex items-center gap-1.5">
            <Kbd>↑</Kbd>
            <Kbd>↓</Kbd> to move
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Kbd>↵</Kbd> to open
          </span>
          <span className="ml-auto inline-flex items-center gap-1.5">
            <Kbd>/</Kbd> opens this from anywhere
          </span>
        </div>
      </Modal>
    </>
  );
};
