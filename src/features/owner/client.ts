import type { Command, Reply } from "./contract";
import type { Placement } from "../tree/ornaments/editor";

export class RequestError extends Error {
  constructor(public status: number) {
    super(
      status === 401
        ? "This session, code or link is no longer valid. Restore access to continue."
        : status === 409
          ? "That spot changed. Reopen your tree to refresh."
          : status === 429
            ? "Too many attempts. Please try again in 15 minutes."
            : status === 403
              ? "Security check failed. Refresh and try again."
              : status === 400
                ? "Check your entries and try again."
                : "We couldn’t reach your tree. Please try again.",
    );
  }
}
export async function call(
  command: Command,
  challenge?: string,
): Promise<Reply> {
  if (command.action !== "home" && command.action !== "open")
    return send(command, challenge);

  // Only retry read-only commands. Never replay a mutation or Turnstile proof.
  const read = async () => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    try {
      return await send(command, undefined, controller.signal);
    } finally {
      clearTimeout(timer);
    }
  };
  try {
    return await read();
  } catch (error) {
    if (
      error instanceof RequestError &&
      ![502, 503, 504].includes(error.status)
    )
      throw error;
    if (globalThis.navigator?.onLine === false) throw error;
    await new Promise((resolve) => setTimeout(resolve, 500));
    return read();
  }
}

async function send(
  command: Command,
  challenge?: string,
  signal?: AbortSignal,
): Promise<Reply> {
  const response = await fetch("/api/owner", {
    signal,
    method: "POST",
    cache: "no-store",
    credentials: "same-origin",
    redirect: "error",
    headers: { "content-type": "application/json", "x-ornami": "1" },
    body: JSON.stringify({ command, challenge }),
  });
  if (!response.ok) throw new RequestError(response.status);
  return response.json();
}

export async function decorate(
  treeId: string,
  before: readonly Placement[],
  next: readonly Placement[],
) {
  if (next.length > before.length) {
    const { slotId, ornamentId } = next[next.length - 1];
    const { placement } = await call({
      action: "add",
      treeId,
      slotId,
      ornamentId,
    });
    if (!placement) throw new RequestError(409);
    return [...before, placement];
  }
  const removed = before.find((old) => !next.some((p) => p.id === old.id));
  if (removed)
    await call({ action: "remove", treeId, placementId: removed.id });
  else {
    const moved = next.find((p) =>
      before.some((old) => old.id === p.id && old.slotId !== p.slotId),
    );
    if (!moved) {
      const painted = next.find((p) =>
        before.some(
          (old) => old.id === p.id && old.finish?.color !== p.finish?.color,
        ),
      );
      if (!painted) throw new RequestError(400);
      await call({
        action: "paint",
        treeId,
        placementId: painted.id,
        color: painted.finish?.color ?? null,
      });
      return next;
    }
    await call({
      action: "move",
      treeId,
      placementId: moved.id,
      slotId: moved.slotId,
    });
  }
  return next;
}
