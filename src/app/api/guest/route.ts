import { runtimeDatabase } from "@/db/runtime";
import { guestResponse } from "@/features/guest/http";
import { settings } from "@/features/owner/runtime";

export function POST(request: Request) {
  return guestResponse(request, settings, () => runtimeDatabase(settings));
}
