import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Challenge } from "../owner/challenge";
import { useLanguage } from "../i18n/language";
import { categories } from "./contract";

export function Report({
  owner,
  siteKey,
  submit,
}: {
  owner?: boolean;
  siteKey?: string;
  submit: (
    category: (typeof categories)[number],
    description: string,
    proof: string,
  ) => Promise<unknown>;
}) {
  const { tr } = useLanguage();
  const [open, setOpen] = useState(false);
  const [proof, setProof] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState("idle");
  return (
    <details
      className="my-3 text-start text-sm"
      onToggle={(event) => {
        setOpen(event.currentTarget.open);
        if (!event.currentTarget.open) setProof("");
      }}
    >
      <summary className="min-h-11 cursor-pointer py-3 font-semibold underline">
        {tr("Report abuse")}
      </summary>
      {state === "sent" ? (
        <p role="status">{tr("Thank you for flagging this for review.")}</p>
      ) : (
        <form
          className="grid min-w-0 gap-3"
          onSubmit={async (event) => {
            event.preventDefault();
            if (state === "busy") return;
            const data = new FormData(event.currentTarget);
            const category = categories.find((c) => c === data.get("category"));
            if (!category) return;
            setState("busy");
            try {
              await submit(
                category,
                String(data.get("description") ?? ""),
                proof,
              );
              setState("sent");
            } catch {
              setAttempt((n) => n + 1);
              setProof("");
              setState("error");
            }
          }}
        >
          <label>
            {tr("Reason")}
            <select
              name="category"
              required
              className="block min-h-11 w-full rounded-lg border bg-background p-2"
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {tr(c)}
                </option>
              ))}
            </select>
          </label>
          {owner ? (
            <p>{tr("Greeting text will stay private.")}</p>
          ) : (
            <label>
              {tr("Optional details. Leave out private information.")}
              <input
                name="description"
                maxLength={500}
                className="block min-h-11 w-full rounded-lg border p-2"
              />
            </label>
          )}
          {open && !owner && (
            <Challenge key={attempt} siteKey={siteKey} onToken={setProof} />
          )}
          {state === "error" && (
            <p role="alert">
              {tr("Unable to send. Try later or contact support.")}
            </p>
          )}
          <Button
            className="min-h-11"
            type="submit"
            disabled={state === "busy" || (!owner && !proof)}
          >
            {tr("Send report")}
          </Button>
        </form>
      )}
      <a className="inline-block py-3 underline" href="/privacy#support">
        {tr("Contact support")}
      </a>
    </details>
  );
}
