"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import { motion } from "framer-motion";
import { Drawer } from "@mantine/core";
import { useDisclosure } from "@mantine/hooks";
import { HamburgerMenu } from "iconsax-reactjs";

import { WhiteLogo } from "./icons";
import { useAuth } from "../../contexts/auth-context";
import {
  getNavigationForRole,
  isNavActive,
  NavItem,
} from "../../config/navigation";
import { UserRole, getRoleDisplayName } from "../../types/auth";
import { useNavBadges } from "../../hooks/use-nav-badges";
import { brand, gold, gray } from "../ui/tokens";

/** "99+" past two digits, so the pill keeps its size. */
const badgeText = (n: number) => (n > 99 ? "99+" : String(n));

const NavLink = ({
  item,
  active,
  layoutId,
  badge = 0,
}: {
  item: NavItem;
  active: boolean;
  layoutId: string;
  /** Work waiting behind this entry. */
  badge?: number;
}) => (
  <Link
    href={item.href as string}
    aria-current={active ? "page" : undefined}
    className={clsx(
      "group relative flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors duration-200",
      active ? "text-white" : "text-brand-100/75 hover:bg-white/[0.06] hover:text-white"
    )}
  >
    {active && (
      <motion.span
        layoutId={layoutId}
        className="absolute inset-0 rounded-xl bg-white/[0.12] ring-1 ring-inset ring-white/10"
        transition={{ type: "spring", stiffness: 420, damping: 34 }}
      >
        <span className="absolute left-0 top-1/2 h-5 w-1 -translate-y-1/2 rounded-r-full bg-gold-400" />
      </motion.span>
    )}
    {item.icon && (
      <item.icon
        size={19}
        color={active ? gold[400] : brand[200]}
        variant={active ? "Bold" : "Linear"}
        className="relative shrink-0 transition-transform duration-200 group-hover:scale-110"
      />
    )}
    <span className="relative truncate">{item.label}</span>
    {badge > 0 && (
      <span className="relative ml-auto inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-gold-400 px-1.5 text-[11px] font-semibold text-brand-950 tabular-nums shadow-sm">
        <span className="sr-only">, </span>
        {badgeText(badge)}
        <span className="sr-only"> waiting</span>
      </span>
    )}
  </Link>
);

/** Role-aware navigation list, shared by the desktop rail and mobile drawer. */
const NavList = ({ layoutId }: { layoutId: string }) => {
  const pathname = usePathname();
  const { user } = useAuth();
  const items = getNavigationForRole(user?.role ?? UserRole.CLIENT);
  const badges = useNavBadges();

  return (
    <nav aria-label="Main" className="relative flex flex-col gap-1">
      {items.map((item) =>
        item.children ? (
          <div key={item.label} className="mt-5 flex flex-col gap-1">
            <h4 className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-brand-200/50">
              {item.label}
            </h4>
            {item.children.map((child) => (
              <NavLink
                key={child.href}
                item={child}
                layoutId={layoutId}
                active={isNavActive(pathname, child.href as string)}
                badge={badges[child.href as string]}
              />
            ))}
          </div>
        ) : item.href ? (
          <NavLink
            key={item.href}
            item={item}
            layoutId={layoutId}
            active={isNavActive(pathname, item.href)}
            badge={badges[item.href]}
          />
        ) : null
      )}
    </nav>
  );
};

const RoleFooter = () => {
  const { user } = useAuth();
  if (!user) return null;
  return (
    <div className="relative mt-auto rounded-xl bg-white/[0.06] px-3 py-3 ring-1 ring-inset ring-white/10">
      <p className="text-[11px] uppercase tracking-[0.12em] text-brand-200/60">
        Signed in as
      </p>
      <p className="mt-0.5 flex items-center gap-2 text-sm font-medium text-white">
        <span className="relative flex h-2 w-2">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-gold-400 opacity-60 motion-reduce:hidden" />
          <span className="relative inline-flex h-2 w-2 rounded-full bg-gold-400" />
        </span>
        {getRoleDisplayName(user.role)}
      </p>
      {/* A warehouse-desk session is tied to one warehouse (AUTH-03). */}
      {user.warehouse?.name && (
        <p className="mt-1.5 truncate text-xs text-brand-100/80">
          At the {user.warehouse.name} desk
        </p>
      )}
    </div>
  );
};

/** Deep-pine surface with a soft glow and fine dot texture. */
const SidebarSurface = ({ children }: { children: React.ReactNode }) => (
  <div className="relative flex h-full flex-col gap-6 overflow-hidden bg-gradient-to-b from-brand-950 via-brand-900 to-brand-950 px-3 py-5 text-white">
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:18px_18px]"
    />
    <div
      aria-hidden
      className="animate-drift pointer-events-none absolute -left-20 top-1/3 h-64 w-64 rounded-full bg-brand-500/25 blur-3xl"
    />
    <div
      aria-hidden
      className="pointer-events-none absolute -bottom-24 -right-16 h-56 w-56 rounded-full bg-gold-500/15 blur-3xl"
    />
    <div className="relative flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto">
      {children}
    </div>
  </div>
);

const Brand = () => (
  <Link
    href="/dashboard"
    aria-label="SecureStore dashboard"
    className="flex items-center px-2"
  >
    <WhiteLogo width="104" height="52" />
  </Link>
);

/** Desktop navigation rail (lg and up). */
export const Sidebar = () => (
  <aside className="hidden h-full w-[256px] shrink-0 lg:block">
    <SidebarSurface>
      <Brand />
      <NavList layoutId="nav-active-desktop" />
      <RoleFooter />
    </SidebarSurface>
  </aside>
);

/** Hamburger + slide-over navigation for screens below lg. */
export const MobileNav = () => {
  const [opened, { open, close }] = useDisclosure(false);
  const pathname = usePathname();

  // Navigating from the drawer should dismiss it.
  useEffect(() => {
    close();
  }, [pathname, close]);

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label="Open navigation"
        className="-ml-1 inline-flex h-9 w-9 items-center justify-center rounded-lg hover:bg-gray-100 lg:hidden"
      >
        <HamburgerMenu size={20} color={gray[600]} />
      </button>
      <Drawer
        opened={opened}
        onClose={close}
        size={280}
        padding={0}
        withCloseButton={false}
        classNames={{ body: "h-full", content: "!bg-brand-950" }}
      >
        <SidebarSurface>
          <Brand />
          <NavList layoutId="nav-active-mobile" />
          <RoleFooter />
        </SidebarSurface>
      </Drawer>
    </>
  );
};
