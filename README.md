# Ornami

Ornami brings a Filipino Christmas tradition to friends and family across distances. The idea is simple. Create a 3D Christmas tree, share an invite code and let loved ones hang ornaments with personal greetings. On Christmas Day, open each message.

**Today’s build** includes a responsive landing page, animated SVG tree, FAQ and a walkthrough. Create Your Tree and Join a Tree open informational previews. No data is collected or stored by these flows. Interactive 3D placement, persistence, owner access, email recovery and payments are outside this release.

## Stack

| Area | Technology and status |
| --- | --- |
| Application | Next.js App Router, React, strict TypeScript and Bun |
| Interface | Tailwind CSS, shadcn/ui with Base UI, Lucide and CSS animation |
| Workers | vinext, Vite, Cloudflare Workers, Images, static assets and KV |
| Future interactions | Motion, Three.js, React Three Fiber and Drei |
| Future services | Neon PostgreSQL with Drizzle, Resend for optional verified email recovery and Cloudflare R2 for objects |
| Checks | ESLint, TypeScript, Playwright and Vitest for future unit tests |

The landing page needs no database, email provider or R2 bucket. R2 is not bound yet. The KV binding is for vinext caching.

## Local development

Install Bun 1.5.0 and a current Node.js LTS runtime. From the repository root run

```sh
bun install --frozen-lockfile
bun run dev
```

Open [localhost:3000](http://localhost:3000). For local overrides, copy .env.example to .env.local if that file does not already exist. Leave unused service keys blank. Never expose secrets through NEXT_PUBLIC_ variables.

To develop against Cloudflare locally, stop Next and run `bun run dev:vinext` at [localhost:3001](http://localhost:3001). Run the two toolchains sequentially because both generate types in .next.

## Verify a change

```sh
bun run lint
bun run build
bun run build:vinext
bun run typecheck
bun run start
```

Typecheck runs Next type generation before TypeScript to restore route declarations after vinext. With the production server running, use a second terminal for browser tests.

```sh
bunx playwright install chromium
bunx playwright test tests/landing.spec.ts
```

With Google Chrome already installed, skip the browser download and use `PLAYWRIGHT_CHANNEL=chrome bunx playwright test tests/landing.spec.ts`. Set PLAYWRIGHT_BASE_URL to test a different preview URL. The tests cover four viewport widths, navigation, dialogs, focus restoration and animation controls.

## Cloudflare deployment

1. Run the checks above. Stop the Next server and run `bun run start:vinext` to preview the Workers build. Check the printed URL, landing page, parol asset and dialog interactions.
2. Confirm the target Cloudflare account, deployment permissions and intended KV namespace. Authenticate the Cloudflare CLI in the deployment environment. Review cloudflare.config.ts for the ornami Worker and its ASSETS, IMAGES and VINEXT_KV_CACHE bindings. vite.config.ts connects the image optimizer and KV adapter.
3. When release is authorized, run `bun run deploy:vinext`. Verify the deployed root, static assets and preview controls on the resulting Worker URL.

## Project layout

- `src/app` contains the root layout, routes and shared design tokens.
- `src/features/landing` owns the landing experience, including the server-rendered SVG tree and client dialogs.
- `src/components/ui` holds reusable shadcn primitives.
- `tests` contains Playwright browser checks.

Future features must preserve registration-free participation. The public invite code must never grant owner access. Only the owner may receive greeting contents, and only after the server verifies the designated Christmas Day reveal.
