import { useLanguage } from "@/features/i18n/language";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { field } from "../owner/forms";
import { displayCode } from "../guest/contract";
import { inviteUrl } from "./public";

export function supported(data: ShareData) {
  try {
    return (
      typeof navigator.share === "function" &&
      (typeof navigator.canShare === "function"
        ? navigator.canShare(data)
        : !data.files)
    );
  } catch {
    return false;
  }
}
export async function share(data: ShareData, setStatus: (s: string) => void) {
  setStatus("");
  try {
    await navigator.share(data);
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") return;
    setStatus(
      data.files
        ? "Couldn’t share. Download the PNG instead."
        : "Couldn’t share. Copy the link instead.",
    );
  }
}

export function InviteActions({
  code,
  guest = false,
  copyOnly = false,
}: {
  code: string;
  guest?: boolean;
  copyOnly?: boolean;
}) {
  const { tr } = useLanguage();

  const [status, setStatus] = useState("");
  const url = inviteUrl(code);
  async function copy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setStatus(label + " copied.");
    } catch {
      setStatus("Select the public " + label + " above and copy it manually.");
    }
  }
  return (
    <div className="grid min-w-0 gap-2">
      {(
        [
          ["link", url],
          ["code", displayCode(code)],
        ] as const
      ).map(
        ([label, value]) =>
          value &&
          (!guest || label === "link" || !url) && (
            <div key={label} className="flex min-w-0 items-center gap-2">
              <input
                aria-label={tr("Public invite") + " " + label}
                className={field + " mt-0 min-w-0 flex-1"}
                value={value}
                readOnly
                onFocus={(e) => e.target.select()}
              />
              <Button
                className="min-h-11"
                variant="outline"
                onClick={() => copy(label, value)}
              >
                {tr("Copy")} {label}
              </Button>
            </div>
          ),
      )}
      {!url && <p>{tr("Link unavailable. Share the public code instead.")}</p>}
      {!copyOnly && url && supported({ url }) && (
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => share({ url }, setStatus)}
        >
          {tr("Share link")}
        </Button>
      )}
      <p role="status" className="text-sm empty:hidden">
        {tr(status)}
      </p>
    </div>
  );
}
