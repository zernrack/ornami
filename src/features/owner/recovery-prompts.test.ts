import { expect, it, vi } from "vitest";
import { promptReview } from "../../../scripts/recovery-prompts";

vi.mock("server-only", () => ({}));

const id = "00000000-0000-4000-8000-000000000001";
const evidence = "prior-owner-record";
const email = "recipient@example.org";
const approval = "APPROVE CASE-1 " + id;

function prompts(...answers: string[]) {
  const ask = vi.fn(async (prompt: string) => {
    const answer = answers.shift();
    if (answer === undefined) throw Error("Unexpected prompt: " + prompt);
    return answer;
  });
  const report = vi.fn();
  return { ask, report, result: promptReview(ask, report) };
}

it.each(["1", " CASE-1 ", "case-1"])(
  "normalizes reviewed reference %s before approval",
  async (input) => {
    const { result } = prompts(input, evidence, id, email, email, approval);
    expect(await result).toEqual({
      caseId: "CASE-1",
      evidence,
      treeId: id,
      email,
    });
  },
);

it("retries invalid fields immediately and restarts mismatched email entry", async () => {
  const { ask, report, result } = prompts(
    "CASE-",
    "1",
    "link",
    evidence,
    "bad-id",
    id,
    "invalid",
    email,
    "other@example.org",
    email,
    email,
    approval,
  );
  expect(await result).toMatchObject({ email });
  for (const i of [0, 2, 4, 6])
    expect(ask.mock.calls[i][0]).toBe(ask.mock.calls[i + 1][0]);
  expect(ask.mock.calls[9][0]).toBe(ask.mock.calls[6][0]);
  expect(JSON.stringify(report.mock.calls)).not.toContain("@");
});

it("cancels before enrollment on exit or incorrect approval", async () => {
  expect(await prompts("1", "cancel").result).toBeNull();
  expect(
    await prompts("1", evidence, id, email, email, "yes").result,
  ).toBeNull();
});
