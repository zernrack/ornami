<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Ornami contributor guide

Ornami is a mobile-first Filipino Christmas experience. A host invites loved ones to decorate a tree with sealed greetings. The host opens them on Christmas Day. This foundation contains the landing page and explanatory previews only.

## Product boundaries

- Keep creation and guest participation account-free. No registration, passwords or required email. Reserve verified email for optional future recovery.
- Public invite codes grant guest access only. Keep owner credentials separate and out of public URLs, logs, analytics and shared caches.
- When greetings ship, authorize the owner and enforce the designated Christmas Day reveal on the server. Never send sealed message contents in HTML, client props, API payloads or cached previews. Agree on the reveal timezone before implementing date logic.
- Keep previews honest. Do not add persistence, owner access, recovery, payments or interactive 3D placement as part of the foundation.

## Architecture and style

- Read the installed Next guides above before editing. Use Bun and strict TypeScript, named feature exports, PascalCase components, kebab-case files and the @/ import alias.
- Keep src/app responsible for routing, metadata and composition. Route handlers should parse input, delegate to feature logic and translate results into responses. Keep business rules independent of React and storage.
- Group related components, styles and future services under src/features/<feature>. Keep secrets and infrastructure calls in server-only modules. Prefer Server Components and isolate browser behavior in small client components.
- Use src/components/ui for reusable shadcn primitives and src/app/globals.css for shared Tailwind tokens. Keep feature animations local. Extract shared helpers into src/lib only when reused.
- Design for small touchscreens first. Preserve keyboard operation, visible focus, descriptive labels and reduced motion. Keep the landing page free of WebGL and remote font downloads. Defer 3D libraries to future interactive routes.
- Preserve Cloudflare bindings, vinext plugins and cache behavior. Avoid new dependencies without a concrete need. Keep local secrets out of git.

## Verification

Run bun run lint, bun run build, bun run build:vinext and bun run typecheck sequentially. Both frameworks generate route declarations in .next. Run the Playwright suite as described in README.md for UI changes. Check phone and desktop layouts, keyboard focus, pause and reduced motion. Exercise the Workers preview when changing runtime behavior. Add Vitest coverage for new business rules, including access denial and reveal boundaries when those features ship.

Report remaining limitations. Deployment requires explicit direction.

## GitHub Workflow

Use gh-axi for GitHub operations, including pull requests, issues, and CI status checks.

For every implementation task:

1. Create a feature branch.
2. Implement the requested changes.
3. Run linting, type checking, tests, and build.
4. Commit using Conventional Commits.
5. Push the feature branch.
6. Create a pull request using gh-axi.
7. Report the PR URL and validation results.

Never merge into main without explicit approval.
