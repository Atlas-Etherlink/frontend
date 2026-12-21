import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { BetaNoticeModal } from "@/components/beta/BetaNoticeModal";
import { Navbar } from "@/components/navbar/Navbar";
import { Footer } from "@/components/footer/Footer";
import { StoreProvider } from "@/components/providers/StoreProvider";
import { Web3Provider } from "@/components/providers/Web3Provider";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Atlas — Non-custodial Earn on Tezos X",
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
      className={`${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans bg-background text-primary">
        <StoreProvider>
          <Web3Provider>
            <Navbar />
            <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
              {children}
            </main>
            <Footer />
            <BetaNoticeModal />
          </Web3Provider>
        </StoreProvider>
      </body>
    </html>
  );
}
