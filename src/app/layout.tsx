import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/navbar/Navbar";
import { NetworkSwitcher } from "@/components/network/NetworkSwitcher";
import { NetworkProvider } from "@/components/providers/NetworkProvider";
import { Web3Provider } from "@/components/providers/Web3Provider";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const playfair = Playfair_Display({
  subsets: ["latin"],
  variable: "--font-playfair",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Atlas — Morpho Earn on Etherlink",
  description:
    "All markets are fully non-custodial. Transactions settle on the Morpho protocol.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans bg-canvas text-primary bg-dot-pattern">
        <NetworkProvider>
          <Web3Provider>
            <Navbar />
            <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 pb-24">
              {children}
            </main>
            <NetworkSwitcher />
          </Web3Provider>
        </NetworkProvider>
      </body>
    </html>
  );
}
