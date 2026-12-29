import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

import { AuthShell } from "@/components/auth-shell";
import { Providers } from "@/components/providers";
import { TooltipProvider } from "@/components/ui/tooltip";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Test Suite Dashboard — sc-frontend E2E",
  description:
    "Doc-driven AI Playwright test generation, human diff review, test execution, and Jira bug tracking for sc-frontend.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full font-sans">
        <Providers>
          <TooltipProvider>
            <AuthShell>{children}</AuthShell>
          </TooltipProvider>
        </Providers>
      </body>
    </html>
  );
}
