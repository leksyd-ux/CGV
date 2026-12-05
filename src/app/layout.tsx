// PLACEHOLDER(brand-approval): brand palette in design-tokens.css is pending owner approval (DS-03)
import type { Metadata } from "next";
import { Fraunces, Nunito_Sans } from "next/font/google";
import type { ReactNode } from "react";
import "../config/design-tokens.css";
import "./globals.css";

const fraunces = Fraunces({
  subsets: ["latin"],
  axes: ["SOFT", "opsz"],
  variable: "--font-fraunces",
  fallback: ["Georgia", "Times New Roman", "serif"],
  display: "swap",
});

const nunitoSans = Nunito_Sans({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-nunito-sans",
  fallback: ["Helvetica Neue", "Arial", "sans-serif"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "PLACEHOLDER(name)",
  description: "Household Food and Pantry Web App",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${fraunces.variable} ${nunitoSans.variable}`}>
      <body className="min-h-screen bg-background font-body text-on-background antialiased">
        {children}
      </body>
    </html>
  );
}
