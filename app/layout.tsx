import React from "react";
import type { Metadata, Viewport } from "next";
import { Barlow_Condensed, Inter } from "next/font/google";
import Providers from "./providers";
import Header from "./components/shell/Header";
import BottomDock from "./components/shell/BottomDock";
import Footer from "./components/shell/Footer";
import "./globals.css";

const display = Barlow_Condensed({ subsets: ["latin"], weight: ["500", "600", "700", "800"], variable: "--font-barlow", display: "swap" });
const sans = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Cyber Warriors", template: "%s | Cyber Warriors" },
  description: "Official Club Platform for Cyber Warriors",
  icons: { icon: "/logo.jpg", shortcut: "/logo.jpg", apple: "/logo.jpg" },
};

export const viewport: Viewport = { themeColor: "#0b0c0b", width: "device-width", initialScale: 1 };

const themeScript = `try{if(localStorage.getItem('cw_theme_preference')==='light')document.documentElement.classList.remove('dark')}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`dark ${display.variable} ${sans.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Noto+Sans+Bengali:wght@400;600;700&display=swap"
        />
      </head>
      <body className="relative flex min-h-screen flex-col antialiased">
        <Providers>
          <Header />
          <main className="w-full flex-grow pb-24 md:pb-0">{children}</main>
          <Footer />
          <BottomDock />
        </Providers>
      </body>
    </html>
  );
}