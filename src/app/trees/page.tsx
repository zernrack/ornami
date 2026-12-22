import { OwnerPage } from "@/features/owner/owner-page";

export const metadata = {
  title: "My trees | Ornami",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};
export default function Trees() {
  return <OwnerPage />;
}
