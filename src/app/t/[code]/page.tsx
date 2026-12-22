import { Text } from "@/features/i18n/language";
import { Suspense } from "react";
import { GuestPage } from "@/features/guest/guest-page";
import { publicMetadata } from "@/features/sharing/public";
import { publicName } from "@/features/sharing/lookup";
import { settings } from "@/features/owner/runtime";

import { cookies } from "next/headers";
import { preference } from "@/features/i18n/locale";
import { connection } from "next/server";
export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  await connection();
  return publicMetadata(
    (await params).code,
    publicName,
    settings.NEXT_PUBLIC_APP_URL,
    preference((await cookies()).get("ornami-lang")?.value),
  );
}
export default function Page() {
  return (
    <Suspense
      fallback={
        <p role="status">
          <Text copy="Lighting the tree…" />
        </p>
      }
    >
      <GuestPage />
    </Suspense>
  );
}
