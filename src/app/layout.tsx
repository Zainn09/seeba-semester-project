import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { CartProvider } from "@/components/CartProvider";
import Header from "@/components/Header";
import Footer from "@/components/Footer";

function HeaderFallback() {
  // Matches header height to avoid layout shift while the session resolves.
  return <div className="h-16 border-b border-slate-200 bg-white" aria-hidden />;
}

export const metadata: Metadata = {
  title: {
    default: "Stocky — E-Commerce & Inventory",
    template: "%s · Stocky",
  },
  description:
    "Full-stack e-commerce and inventory management platform built for the Cloud Computing semester project.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="flex min-h-full flex-col">
        <CartProvider>
          <Suspense fallback={<HeaderFallback />}>
            <Header />
          </Suspense>
          <main className="flex-1">{children}</main>
          <Footer />
        </CartProvider>
      </body>
    </html>
  );
}
