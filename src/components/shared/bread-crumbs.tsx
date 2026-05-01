"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight2, Home2 } from "iconsax-reactjs";

export default function Breadcrumbs() {
  const pathname = usePathname();

  // Skip if we're on the homepage
  if (pathname === "/") return null;

  // Split and decode the pathname segments
  const segments = pathname
    .split("/")
    .filter(Boolean)
    .map((segment) => decodeURIComponent(segment));

  // Create the breadcrumb items
  const breadcrumbItems = [
    { label: "Home", href: "/" },
    ...segments.map((segment, index) => {
      const href = `/${segments.slice(0, index + 1).join("/")}`;
      // Convert segment to title case (capitalize first letter of each word)
      const label = segment
        .split("-")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");

      return { label, href };
    }),
  ];

  return (
    <nav className="flex items-center gap-1 text-sm">
      {breadcrumbItems.map((item, index) => {
        const isFirst = index === 0;
        const isLastItem = index === breadcrumbItems.length - 1;

        return (
          <div key={item.href} className="flex items-center">
            {!isFirst && (
              <ArrowRight2 size={14} className="mx-1 text-[#98A2B3]" />
            )}
            {isFirst ? (
              <Link
                href={item.href}
                className="flex items-center gap-1.5 px-2 py-1 rounded-md text-[#475467] hover:text-[#3850d9] hover:bg-[#F4F3FF] transition-colors text-[13px] font-medium"
              >
                <Home2 size={14} color="currentColor" variant="Bold" />
                <span>{item.label}</span>
              </Link>
            ) : isLastItem ? (
              <span className="px-2 py-1 rounded-md bg-gradient-to-br from-[#F4F3FF] to-[#EEF2FF] text-[#3850d9] text-[13px] font-semibold tracking-tight ring-1 ring-inset ring-[#E0DDFF]">
                {item.label}
              </span>
            ) : (
              <Link
                href={item.href}
                className="px-2 py-1 rounded-md text-[#475467] hover:text-[#3850d9] hover:bg-[#F4F3FF] transition-colors text-[13px] font-medium"
              >
                {item.label}
              </Link>
            )}
          </div>
        );
      })}
    </nav>
  );
}
