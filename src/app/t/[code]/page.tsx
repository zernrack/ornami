import { Suspense } from "react";
import { GuestPage } from "@/features/guest/guest-page";
export const metadata = {
  title: "Visit a Christmas tree | Ornami",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
} as const;
export default function Page() {
  return (
    <Suspense fallback={<p role="status">Lighting the tree…</p>}>
      <GuestPage />
    </Suspense>
  );
}
