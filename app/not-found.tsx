import type { Metadata } from "next";

import { NotFoundScreen } from "@/src/components/shared/not-found-screen";

export const metadata: Metadata = {
  title: "Page not found · SecureStore",
};

export default function NotFound() {
  return <NotFoundScreen />;
}
