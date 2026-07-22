import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "UXRadar — Detect conversion killers in under 60 seconds",
  description:
    "Evidence-based UX, accessibility, and conversion audits for public websites. Optionally attest report hashes on Solana.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
