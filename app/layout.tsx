import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import "@mantine/core/styles.layer.css";
import "@mantine/dates/styles.layer.css";
import "@mantine/dropzone/styles.css";
import { Providers } from "@/src/components/providers";

/*
 * UI typeface. Geist is neutral and highly legible at small sizes, with
 * tabular figures that keep numbers aligned in dense financial tables.
 */
const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
  display: "swap",
});

/* Codes, receipt numbers, slugs and one-time passwords. */
const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

/** Tints mobile browser chrome to the brand's deep pine. */
export const viewport: Viewport = {
  themeColor: "#0d3b31",
};

export const metadata: Metadata = {
  title: "SecureStore — warehouse receipts, simplified",
  description:
    "Pledge, withdraw and trade your warehouse receipts in real time.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${geist.variable} ${geistMono.variable} antialiased`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
