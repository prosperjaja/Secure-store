"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

import { findNavItem } from "../../config/navigation";
import { useAuth } from "../../contexts/auth-context";

/**
 * Names the browser tab after the page, so tabs, history and bookmarks
 * tell pages apart. A page in the sidebar takes its sidebar name (the
 * dashboard's heading is a greeting); a page below one, such as a client,
 * takes its own title, falling back to the section it belongs to.
 */
export const DocumentTitle = ({ title }: { title?: string }) => {
  const pathname = usePathname();
  const { user } = useAuth();

  useEffect(() => {
    const nav = user ? findNavItem(pathname, user.role) : undefined;
    const name = (nav?.href === pathname ? nav.label : title) ?? nav?.label;
    const wanted = name ? `${name} · SecureStore` : "SecureStore";
    const apply = () => {
      if (document.title !== wanted) document.title = wanted;
    };
    apply();
    // Next re-renders the root layout's <title> after some router updates,
    // which would put the generic name back; restore ours when it does.
    const observer = new MutationObserver(apply);
    observer.observe(document.head, {
      subtree: true,
      childList: true,
      characterData: true,
    });
    return () => observer.disconnect();
  }, [pathname, title, user]);

  return null;
};
