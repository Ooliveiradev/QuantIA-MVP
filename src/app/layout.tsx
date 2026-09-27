import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import { ReportIssueButton } from "@/components/reporte/report-issue-button";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "QuantIA",
  description:
    "Levantamento quantitativo de materiais a partir de plantas baixas em PDF.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable}`}
    >
      <body>
        {children}
        <footer className="border-t bg-card py-4 print:hidden">
          <div className="page-container flex justify-end">
            <ReportIssueButton variant="outline" />
          </div>
        </footer>
      </body>
    </html>
  );
}
