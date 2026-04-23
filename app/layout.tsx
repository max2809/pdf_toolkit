import type { Metadata } from "next";
import Image from "next/image";
import "./globals.css";

export const metadata: Metadata = {
  title: "PDF Toolkit",
  description: "Merge, split, and reorder PDFs — entirely in your browser",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="bg-white">
        <header className="border-b border-slate-200 bg-white px-6 py-4">
          <Image
            src="/workshop_logo_black_new.png"
            alt="Break the Paywall Workshop"
            width={200}
            height={60}
            priority
            className="h-auto max-w-xs"
          />
        </header>
        {children}
      </body>
    </html>
  );
}
