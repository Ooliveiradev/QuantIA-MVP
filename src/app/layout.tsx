import type { Metadata } from "next";
import type { ReactNode } from "react";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";

import { AnalyticsConsent } from "@/components/privacy/analytics-consent";

import "./globals.css";

export const metadata: Metadata = {
  title: "QuantIA",
  description:
    "Levantamento quantitativo de materiais a partir de plantas baixas em PDF.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${GeistSans.variable} ${GeistMono.variable}`}
    >
      <body>
        {children}
        <AnalyticsConsent />
      </body>
    </html>
  );
}
