import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { validateEnvironment } from "@/lib/env";

export const dynamic = "force-dynamic";

validateEnvironment();

export const metadata: Metadata = {
  title: {
    default: "SiteSaathi | Site memory, made clear",
    template: "%s | SiteSaathi",
  },
  description:
    "Voice-first, evidence-based site memory for small residential construction teams.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">{children}</body>
    </html>
  );
}
