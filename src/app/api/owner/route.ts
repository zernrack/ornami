import { after } from "next/server";
import { runtimeDatabase } from "@/db/runtime";
import { handle } from "@/features/owner/http";
import { resend } from "@/features/owner/mail";
import { settings } from "@/features/owner/runtime";

export function POST(request: Request) {
  return handle(request, {
    env: settings,
    connect: () => runtimeDatabase(settings),
    send: resend(settings, request.headers.get("origin") ?? ""),
    later: after,
  });
}
