<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

# Ornami Contributor Guide

Ornami is a mobile-first, Filipino-inspired Christmas experience where hosts invite loved ones to decorate interactive Christmas trees with sealed greetings that can be opened on Christmas Day.

## Product Boundaries

- Keep tree creation and guest participation account-free.
- Do not introduce registration, passwords, or mandatory email addresses.
- Reserve verified email for optional owner access recovery.
- Separate public invite codes from private owner credentials.
- Never expose owner credentials in public URLs, logs, analytics, or shared caches.
- Enforce ownership verification and Christmas Day message restrictions on the server.
- Never send sealed messages through HTML, client props, API responses, or cached previews before authorized reveal.
- Default to midnight on December 25 in Asia/Manila for the designated season. Store the reveal instant in UTC and compare it with trusted server time.
- Keep previews honest. Do not present unfinished functionality as operational.
- Implement features only within the requested task scope. Do not prematurely introduce persistence, access recovery, payments, or other future functionality.

## Architecture and Style

- Read the installed Next.js guides before modifying framework-specific code.
- Use Bun, strict TypeScript, named feature exports, PascalCase components, kebab-case files, and the `@/` import alias.
- Keep `src/app` responsible for routing, metadata, and composition.
- Route handlers should validate input, delegate business logic, and translate results into responses.
- Keep business rules independent of React and storage implementations.
- Organize related components, hooks, configuration, and services under `src/features/<feature>`.
- Keep credentials, database access, and infrastructure operations in server-only modules.
- Prefer Server Components and isolate browser behavior in focused Client Components.
- Use `src/components/ui` for reusable shadcn/ui primitives.
- Use `src/app/globals.css` for shared Tailwind design tokens.
- Keep feature-specific animations and styles local.
- Extract shared helpers into `src/lib` only when genuinely reused.
- Avoid unnecessary dependencies and premature abstractions.

## UI, UX, and Art Direction

- Prioritize small touchscreens while supporting desktop layouts.
- Maintain Ornami's warm, nostalgic, playful, and distinctly Filipino visual identity.
- Preserve the established design system and typography.
- Use Kunchen Lavish for significant visual prototyping and UI/UX review when available.
- Maintain keyboard operation, visible focus, descriptive labels, and reduced-motion support.
- Keep the landing page lightweight and free of unnecessary WebGL initialization and remote font downloads.
- Load interactive 3D scenes only on routes or experiences that require them.
- Use original or appropriately licensed visual assets.
- Never replace existing visual designs unnecessarily.

## 3D Development

- Use Three.js, React Three Fiber, and Drei.
- Prioritize mobile GPU performance and efficient asset loading.
- Reuse geometries and materials where practical.
- Prefer optimized, stylized 3D assets.
- Separate scene rendering, lighting, camera controls, and ornament configuration.
- Keep scene configurations serializable.
- Provide touch controls and a fallback when WebGL is unavailable.
- Never embed private greetings or owner credentials in scene data.
- Follow the `ornami-3d-engine` skill for detailed implementation guidance.

## Infrastructure and Security

- Preserve the existing Cloudflare Workers, vinext, KV, and deployment configurations.
- Use Neon PostgreSQL and Drizzle for persistent application data when required.
- Use Cloudflare R2 for larger application assets when required.
- Use Resend for verified email recovery when implemented.
- Never store private messages, owner credentials, or recovery tokens in shared caches.
- Keep secrets and local environment files out of version control.
- Do not introduce new infrastructure or change deployment adapters without justification and approval.
- Keep the primary branch deployable.

## Agent Skills and Tool Selection

Discover available project skills before implementation. Activate only the skills relevant to the current task.

### Skill Routing

| Task                            | Preferred Skill             |
| ------------------------------- | --------------------------- |
| React and Next.js development   | vercel-react-best-practices |
| UI components and theming       | shadcn                      |
| Accessibility and UX review     | web-design-guidelines       |
| 3D rendering and interactions   | ornami-3d-engine            |
| Visual identity and design      | ornami-art-direction        |
| Ownership and recovery          | ornami-access-control       |
| Christmas message reveal        | ornami-christmas-reveal     |
| Social sharing and image export | ornami-social-sharing       |
| Code validation and delivery    | ornami-quality-gate         |
| Explicit vinext migration       | migrate-to-vinext           |
| Cloudflare infrastructure       | Relevant Cloudflare skills  |
| GitHub operations               | gh-axi                      |

### Skill Rules

- Select skills automatically according to their descriptions and task scope.
- Prefer project-specific conventions over generic skill guidance, subject to user instructions and security requirements.
- Avoid loading unrelated or overlapping skills unnecessarily.
- Activate `ornami-quality-gate` for all application code changes.
- Use Kunchen Lavish for significant UI/UX changes when available.
- Use `gh-axi` for GitHub operations when available.
- Never perform an unrelated migration simply because a migration skill is installed.
- Report skills used in the implementation summary.
- If a relevant skill is unavailable, disclose the limitation and follow existing repository conventions.

## Verification

Run the following commands sequentially:

- `bun run lint`
- `bun run build`
- `bun run build:vinext`
- `bun run typecheck`

Both frameworks generate route declarations inside `.next`. Do not execute their builds concurrently.

Run the Playwright suite according to README.md for UI changes.

For applicable changes:

- Review mobile and desktop layouts.
- Verify keyboard navigation and visible focus.
- Verify pause controls and reduced-motion behavior.
- Exercise the Workers preview when modifying runtime behavior.
- Add Vitest coverage for new business rules.
- Test authorization failures and reveal boundaries when those features are implemented.
- Check public and private cache behavior.
- Review 3D interaction and rendering performance.

Never report skipped or failed checks as passing. Document all remaining limitations.

## Development and Delivery Workflow

For every implementation task:

1. Inspect the existing repository, Git status, and AGENTS.md.
2. Identify and activate relevant skills.
3. Create or reuse the appropriate feature branch.
4. Implement only the requested scope.
5. Review the changes for regressions and unrelated modifications.
6. Run the required verification and quality-gate checks.
7. Commit using Conventional Commits.
8. Push the feature branch and create a pull request using `gh-axi`, when GitHub access is available and the task authorizes the normal delivery workflow.
9. Report the pull request URL and validation results.

Do not ask for confirmation at every routine implementation step. Request clarification when requirements are genuinely ambiguous or when an operation exceeds the authorized scope.

### Pull Request Requirements

Include:

- Summary of changes
- Skills used
- Verification and test results
- Screenshots or preview links for significant UI changes, when available
- Known limitations
- Breaking changes, if applicable

### Deployment Safety

- Use Cloudflare preview deployments for feature validation.
- Preserve existing deployment configuration.
- Never merge into `main` without explicit approval.
- Never initiate production deployment or destructive infrastructure changes without explicit approval.
- Never commit credentials or generated build artifacts.
