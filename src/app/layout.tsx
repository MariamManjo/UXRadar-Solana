import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "UXRadar — UX evidence attested on Solana",
  description:
    "Scan a website for conversion and accessibility issues, then attest the report hash on Solana.",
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
