import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/noto-sans-malayalam/400.css";
import "@fontsource/noto-sans-malayalam/600.css";
import "@fontsource/noto-sans-devanagari/400.css";
import "@fontsource/noto-sans-devanagari/600.css";
import "./globals.css";
import { MotionProvider } from "@/components/motion-provider";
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
      <body className="min-h-full">
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
