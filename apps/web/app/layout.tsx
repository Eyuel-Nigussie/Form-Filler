import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Form Filler — Visa & Government Forms",
  description:
    "Enter your details once, reuse them across every visa, embassy and government form.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
