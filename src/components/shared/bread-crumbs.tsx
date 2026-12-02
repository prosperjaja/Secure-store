"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight2 } from "iconsax-reactjs";

import { useAuth } from "../../contexts/auth-context";
import { findNavItem } from "../../config/navigation";
import { UserRole } from "../../types/auth";
import { gray } from "../ui/tokens";

/**
 * Section › Details trail derived from the nav config, so labels match the
 * sidebar and record ids (UUIDs) never leak into the header.
 */
export default function Breadcrumbs() {
  const pathname = usePathname();
  const { user } = useAuth();
  const section = findNavItem(pathname, user?.role ?? UserRole.CLIENT);

  if (!section?.href) return null;
  const isDetail = pathname !== section.href;

  return (
    <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-sm">
      {isDetail ? (
        <>
          <Link
            href={section.href}
            className="truncate text-gray-500 hover:text-gray-900"
          >
            {section.label}
          </Link>
          <ArrowRight2 size={12} color={gray[400]} className="shrink-0" />
          <span className="truncate font-medium text-gray-900">Details</span>
        </>
      ) : (
        <span className="truncate font-medium text-gray-900">
          {section.label}
        </span>
      )}
    </nav>
  );
}
