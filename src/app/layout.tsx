import type { Metadata } from "next";
import React from "react";
import { Navbar } from "@/components/navbar/Navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "Atlas — Morpho Earn on Etherlink",
  description: "Non-custodial Morpho Earn interface on Etherlink",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-background bg-dot-pattern text-primary">
        <Navbar />
        <div className="flex-1">{children}</div>
      </body>
    </html>
  );
}
