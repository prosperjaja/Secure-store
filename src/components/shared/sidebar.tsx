"use client";

import { usePathname } from "next/navigation";
import { WhiteLogo } from "./icons";
import Link from "next/link";
import clsx from "clsx";
import { motion } from "framer-motion";

import { useAuth } from "../../contexts/auth-context";
import { getNavigationForRole } from "../../config/navigation";
import { UserRole } from "../../types/auth";

export const Sidebar = () => {
  const pathname = usePathname();
  const { user } = useAuth();

  // Get navigation items based on user role, default to client if no user
  const sidebarItems = getNavigationForRole(user?.role || UserRole.CLIENT);

  const isActive = (href: string) => Boolean(pathname?.includes(href));

  return (
    <aside
      className="relative min-w-[230px] h-full p-4 flex flex-col overflow-auto gap-5 text-white"
      style={{
        backgroundImage:
          "radial-gradient(at 20% 12%, rgba(123,76,255,0.45) 0%, transparent 50%), radial-gradient(at 78% 92%, rgba(56,80,217,0.55) 0%, transparent 55%), linear-gradient(180deg, #0E1C43 0%, #16245a 60%, #182E67 100%)",
      }}
    >
      {/* Subtle texture */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.6) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.6) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />
      <div className="pointer-events-none absolute -top-24 -right-12 w-56 h-56 rounded-full bg-[#7a4cff]/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 -left-12 w-56 h-56 rounded-full bg-[#3850d9]/25 blur-3xl" />

      <header className="relative flex items-end gap-0.5">
        <WhiteLogo width="100" height="50" />
      </header>

      <nav className="relative flex flex-col gap-2">
        {sidebarItems.map((item, idx) => (
          <div key={idx} className="flex flex-col gap-1">
            {item.href && (
              <Link
                href={item.href ? item.href : ""}
                className={clsx(
                  "relative w-full px-2.5 py-2 flex items-center gap-2.5 rounded-xl transition-colors",
                  item.href && "cursor-pointer",
                  isActive(item.href as string)
                    ? "bg-white shadow-[0_8px_22px_-10px_rgba(0,0,0,0.45)]"
                    : "hover:bg-white/10"
                )}
              >
                {isActive(item.href as string) && (
                  <motion.span
                    layoutId="sidebar-active-bar"
                    className="absolute -left-1 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-gradient-to-b from-[#7a4cff] to-[#3850d9]"
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  />
                )}
                {item.icon && (
                  <span
                    className={clsx(
                      "inline-flex items-center justify-center w-7 h-7 rounded-lg transition-colors flex-shrink-0",
                      isActive(item.href as string)
                        ? "bg-gradient-to-br from-[#EEF2FF] to-[#F4F3FF] text-[#182E67]"
                        : "bg-white/10 text-white group-hover:bg-white/20"
                    )}
                  >
                    <item.icon
                      color={
                        isActive(item.href as string) ? "#182E67" : "#fff"
                      }
                      size={16}
                      variant={
                        isActive(item.href as string) ? "Bold" : "Outline"
                      }
                    />
                  </span>
                )}

                <span
                  className={clsx(
                    "text-[13px] font-semibold tracking-tight relative",
                    isActive(item.href as string)
                      ? "text-[#182E67]"
                      : "text-white/85"
                  )}
                >
                  {item.label}
                </span>
              </Link>
            )}
            {item.children && (
              <div className="flex flex-col gap-1 mt-3">
                <h4 className="text-white/55 text-[10px] font-bold uppercase tracking-[0.14em] pl-2.5 mb-1">
                  {item.label}
                </h4>
                {item.children.map((child, childIdx) => (
                  <Link
                    href={child.href as string}
                    key={childIdx}
                    className={clsx(
                      "relative w-full px-2.5 py-2 flex items-center gap-2.5 rounded-xl transition-colors",
                      child.href && "cursor-pointer",
                      isActive(child.href as string)
                        ? "bg-white shadow-[0_8px_22px_-10px_rgba(0,0,0,0.45)]"
                        : "hover:bg-white/10"
                    )}
                  >
                    {isActive(child.href as string) && (
                      <motion.span
                        layoutId="sidebar-active-bar"
                        className="absolute -left-1 top-1/2 -translate-y-1/2 h-6 w-1 rounded-r-full bg-gradient-to-b from-[#7a4cff] to-[#3850d9]"
                        transition={{
                          type: "spring",
                          stiffness: 400,
                          damping: 32,
                        }}
                      />
                    )}
                    {child.icon && (
                      <span
                        className={clsx(
                          "inline-flex items-center justify-center w-7 h-7 rounded-lg transition-colors flex-shrink-0",
                          isActive(child.href as string)
                            ? "bg-gradient-to-br from-[#EEF2FF] to-[#F4F3FF] text-[#182E67]"
                            : "bg-white/10 text-white"
                        )}
                      >
                        <child.icon
                          color={
                            isActive(child.href as string) ? "#182E67" : "#fff"
                          }
                          size={16}
                          variant={
                            isActive(child.href as string) ? "Bold" : "Outline"
                          }
                        />
                      </span>
                    )}
                    <span
                      className={clsx(
                        "text-[13px] font-semibold tracking-tight relative",
                        isActive(child.href as string)
                          ? "text-[#182E67]"
                          : "text-white/85"
                      )}
                    >
                      {child.label}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        ))}
      </nav>
    </aside>
  );
};
