import { Language, Text } from "@/features/i18n/language";
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Ornami | A Christmas tree full of love",
  description:
    "Invite loved ones to leave a gift under your Christmas tree and open their messages on Christmas Day.",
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
            <p className="flex flex-wrap items-center justify-center gap-x-2 pb-2 text-muted-foreground">
              <span className="font-heading font-semibold text-foreground">
                Ornami 2026
              </span>
              <span aria-hidden="true" className="text-gold">
                ✦
              </span>
              <span>
                <Text copy="Made with ❤️" />
              </span>
            </p>
          </footer>
        </Language>
      </body>
    </html>
  );
}
