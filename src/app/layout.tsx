import { Language, Text } from "@/features/i18n/language";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ornami | A Christmas tree full of love",
  description:
    "Invite loved ones to hang a greeting on your Christmas tree and open their messages on Christmas Day.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="antialiased">
      <body>
        <Language>
          {children}
          <footer className="bg-background px-4 py-3 text-center text-sm">
            <a
              className="inline-flex min-h-11 items-center font-medium underline underline-offset-4"
              href="/privacy"
            >
              <Text copy="Privacy, terms and abuse reports" />
            </a>
          </footer>
        </Language>
      </body>
    </html>
  );
}
