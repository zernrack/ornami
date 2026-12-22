import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ornami | A Christmas tree full of love",
  description: "Invite loved ones to hang a greeting on your Christmas tree and open their messages on Christmas Day.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="antialiased">
      <body>{children}</body>
    </html>
  );
}
