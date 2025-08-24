import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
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
  title: "Office Editor Demo",
  description: "Edit DOCX and XLSX files in your browser.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="bg-gray-50 text-gray-900">
      <head>
        <Script
          src="https://unpkg.com/mammoth@1.6.0/dist/mammoth.browser.min.js"
          strategy="beforeInteractive"
        />
        <Script
          src="https://unpkg.com/html-docx-js/dist/html-docx.js"
          strategy="beforeInteractive"
        />
      </head>
      <body className={`${geistSans.variable} ${geistMono.variable} font-sans bg-gray-50`}>
        {children}
      </body>
    </html>
  );
}