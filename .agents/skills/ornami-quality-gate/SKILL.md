---
name: ornami-quality-gate
description: Use whenever completing an Ornami code change, validating an implementation, preparing a commit, or creating a pull request. Review the intended diff, verify local and Workers behavior, and report evidence and limitations.
---

# Ornami quality gate

## Establish scope

Read the applicable AGENTS.md and package.json each time. Confirm commands against README.md, test configuration and actual suites. Record the requested outcome, current branch and intended base. A validation request alone does not authorize publishing changes.

Inspect git status, untracked files in scope, unstaged and staged diffs, and the branch diff from the base merge point. Check for unrelated edits, generated files, exposed credentials, private greetings, debug logging and regressions against the requested behavior. Preserve unrelated work and redact any secrets in reports. Check whitespace with `git diff --check` and `git diff --cached --check`.

## Verify the final revision

1. Follow the repository’s current order. Run `bun run lint`, `bun run build`, `bun run build:vinext` and `bun run typecheck` sequentially. Next and vinext share generated route declarations. The typecheck script restores the Next declarations.
2. Run applicable unit tests using the configured script or `bunx vitest run <unit-test-paths>` when only Vitest is installed. Keep Playwright specs out of Vitest. Record missing unit coverage explicitly.
3. Start a fresh `bun run start:vinext` after the build. Exercise affected routes, asset loading, rendering and applicable binding or cache behavior in the local Workers preview. Check for unsupported runtime APIs, hydration errors and differences from Next. A successful bundle alone cannot verify runtime behavior.
4. Set PLAYWRIGHT_BASE_URL to the actual preview URL and run `bunx playwright test` or the configured browser suite. Use PLAYWRIGHT_CHANNEL=chrome when selecting installed Chrome. Include the landing regression suite and relevant new flows. Record the browser and test counts.
5. For UI changes, inspect narrow phone and desktop layouts, overflow, text scaling, touch targets and orientation. Check accessible names, contrast, keyboard order, visible focus, dialog dismissal and focus return, and reduced motion where relevant. Distinguish device testing from emulation.

Run independent checks even if another fails. Diagnose failures, correct in-scope issues and rerun affected checks after edits. Recheck the final diff. Record each result as passed, failed, blocked, skipped or not applicable, with evidence or a reason. Never count missing, skipped, interrupted or failed tests as passed. Surface unresolved failures before claiming readiness.

## Commit and review

Follow the task and repository workflow. For commits, stage only intended paths, inspect the staged diff and use Conventional Commits. When a PR is requested, use a feature branch, confirm its base, push that branch and create the PR or update the existing one. Use gh-axi when available for GitHub operations, including PR creation, inspection and CI checks.

Include the implementation summary, activated skills and their roles, actual commands and test results, relevant UI evidence, remaining limitations and unverified behavior in the PR. Report its URL and distinguish remote CI status from local results. Never automatically merge a PR, deploy or modify production infrastructure as part of validation.
