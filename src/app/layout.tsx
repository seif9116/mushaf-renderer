import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Mushaf Renderer — QCF V2 Reference Implementation",
  description:
    "A minimal Next.js app demonstrating pixel-perfect Quran mushaf rendering using QCF V2 fonts from the Quran Foundation API.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body className="h-full">{children}</body>
    </html>
  );
}
