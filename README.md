# Ornami

Ornami brings a Filipino Christmas tradition to friends and family across distances. The idea is simple. Create a 3D Christmas tree, share an invite code and let loved ones hang ornaments with personal greetings. On Christmas Day, open each message.

**Today’s build** includes accountless creation and persistent owner management at `/trees`. The public `/preview` stays local. Owners can share an invite and guests can leave a gift with a sealed greeting at `/t/[code]`. Only authorized owners can open individual greetings from their tree’s Christmas Day onward.

## Stack

| Area | Technology and status |
| --- | --- |
| Application | Next.js App Router, React, strict TypeScript and Bun |
| Interface | Tailwind CSS, shadcn/ui with Base UI, Lucide and CSS animation |
| Workers | vinext, Vite, Cloudflare Workers, Images, static assets and KV |
| 3D preview | Three.js, React Three Fiber and Drei |
| Future interactions | Motion |
| Persistence | Neon PostgreSQL, Drizzle ORM and the Neon HTTP driver |
| Recovery | Resend for optional verified email recovery |
| Future storage | Cloudflare R2 for objects |
| Checks | ESLint, TypeScript, Playwright and Vitest for unit tests |

The landing page needs no database, email provider or R2 bucket. R2 is not bound yet. The KV binding is for vinext caching.

## Local development

Install Bun 1.5.0 and a current Node.js LTS runtime. From the repository root run

```sh
bun install --frozen-lockfile
bun run dev
```

Open [localhost:3000](http://localhost:3000). For local overrides, copy .env.example to .env.local if that file does not already exist. Leave unused service keys blank. Never expose secrets through NEXT_PUBLIC_ variables.

To develop against Cloudflare locally, stop Next and run `bun run dev:vinext` at [localhost:3001](http://localhost:3001). Run the two toolchains sequentially because both generate types in .next.

## Explore the tree

Open [the local preview](http://localhost:3000/preview) or choose **Preview in 3D** below the landing illustration. Drag to rotate, pinch or scroll to zoom, or use the keyboard-accessible buttons. Spin is opt-in. Without WebGL 2, the illustration remains available. Nothing is saved or shared.

Tap a bauble, bell, mini parol, aginaldo envelope or cookie to hang it automatically, starting on the side facing you. Gifts go directly to eight floor spots around the planter. Each tap adds a new decoration. Rotate to see the back when the front fills up.

Select a placed decoration to **Move** or **Remove** it. Only **Move** shows available destinations. Gifts stay on the ground. **Undo** reverses the latest change, including a confirmed **Reset all**. Use Tab and Enter or Space to navigate, and Escape to cancel selection.

In the public preview, decorations exist only in local React state. Refreshing starts with an empty tree. Each placement has a local ID, catalog ID and slot ID. The catalog and placement rules live in `src/features/tree/ornaments`.

During development, enable **Show attachment slots** to inspect the 42 magenta branch anchors. The slot IDs and local transforms in `src/features/tree/slots.ts` belong to the v1 tree profile. Preserve that mapping when adding new profiles.

## Create and manage a tree

In the appearance editor, choose **Pet** (Filipino **Alaga**) to seat an [Aspin](docs/companions/aspin.png) or [Puspin](docs/companions/puspin.png) beside the tree. **No pet** is the default for new and existing trees. Owners can change this later in Tree settings. The choice is stored in the existing appearance JSON and appears on the interactive tree and exported cards. It uses no decoration slots. The illustrated WebGL fallback stays unchanged.

Choose **Both** (**Pareho**) to have the Aspin and Puspin walk on opposite sides at different speeds. Name tags follow the pets in the interactive scene. Cards show the pets without controls or tags.

Tap the pet or use the paw button for an Aspin bounce or a Puspin stretch. Pets cross in front of the gifts, rest on the left, then return behind the tree. During a walk the pet responds at the next rest stop. Pause returns it to its portrait pose. Reduced motion keeps it still, and both card sizes use the same resting pose.

**Paskong Pinoy** and **Capiz Christmas** share the original `pasko-v1` branch and floor layout. Change the theme in **Tree settings** to preview existing decorations in place, then save. Both themes support the original designs plus Bibingka, Puto bumbong and Capiz star. The theme also sets the gift wrapping, lighting and exported card background.

This catalog update uses the existing tables. Refresh the development catalog using the seed instructions below. Before making the new designs available in another environment, arrange a separately approved catalog update there. The development seed must never run against production.

Choose **Create Your Tree** or visit [My trees](http://localhost:3000/trees). Choose an available theme and a glow, enter a name and optionally add a recovery email. Every new tree starts empty. Save the private code in a password manager immediately. It appears once and must never be shared. It is not an invite.

The speaker button beside the language selector toggles a short chime for buttons and choices. Sound is on by default and the preference is saved locally when browser storage is available.

**My trees** lists trees with active device sessions. Owners add ornaments in the tree editor. Guests send gifts with sealed greetings. Active owner sessions cannot contribute through their own invite. A browser without an owner session is anonymous. Owners can still move existing decorations and remove eligible items. Each change waits for a server acknowledgement. Tree settings let you change the name and glow, verify a recovery email, sign out of one tree or permanently delete it. Undo and reset are local-preview controls.

While signed in, expand **Private recovery code** beneath the tree on `/trees` or in **Tree settings**. Choose **Replace private code** to invalidate that tree’s previous code and copy the new one into a password manager. This keeps the current session and public invitation active. Only a hash is stored, so a previously issued code cannot be displayed again. On another device use **Restore access** and enter the saved private code. No email is needed.

- One active session per tree lasts 30 days. A device can hold cookies for multiple trees. Signing out revokes only the selected session. Requesting a recovery link leaves your current session active. Completing recovery by code or email signs out the previous owner session for that tree on any device, replaces the private code and invalidates pending links. Other trees stay signed in.
- Verification and recovery links expire after 15 minutes. Opening a link does not consume it. Confirm explicitly in the browser. Recovery requests return a generic response and send a separate link for each matching verified tree.
- Losing the code and device session without a verified recovery email permanently loses access. A tree ID alone never grants access.

### Owner configuration

Set `NEXT_PUBLIC_APP_URL` to the exact trusted origin, including the port on localhost. Use HTTPS outside localhost. Match the build and runtime origins. Do not force development `NODE_ENV` for production builds. Cookies use the host-only `__Host-` prefix, Secure, HttpOnly and SameSite=Lax. The shell contains no owner data. Only same-origin JSON POSTs with the application header can reach the private, no-store API. Never add request bodies, cookies, responses or email links to logs or analytics.

| Setting | Configuration |
| --- | --- |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Server-only Worker secrets. Use an authorized sender and disable email link tracking. Keep recovery optional. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Public widget key for the target hostname. Required for guest submissions. |
| `TURNSTILE_SECRET_KEY` | Server-only secret required when the site key is configured. |

Set the public build settings per environment and configure the secret bindings independently before deploying. Local Next reads the server environment. The vinext server resolves the same settings from Worker bindings. The owner API uses PostgreSQL counters shared across instances, including five creations per source per 15 minutes and three recovery requests per destination per 15 minutes. Cloudflare supplies the source address. Without its trusted header, local requests share a fallback bucket. Never expose a standalone server that accepts spoofed Cloudflare headers.

For a configured Turnstile widget, use an approved development hostname matching `NEXT_PUBLIC_APP_URL`. [Cloudflare error 110200](https://developers.cloudflare.com/turnstile/troubleshooting/client-side-errors/error-codes/) means the hostname is unauthorized. Use a separate development widget for local testing. Keep production hostname checks enabled. [Cloudflare test keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) exercise Siteverify responses separately. A dummy success does not establish a valid token for the application hostname.

## Database development

Landing, local preview and builds work without database access. Persistent trees require a migrated and seeded Neon branch. Use the two variable names below in every environment. The application has no direct-URL fallback. Drizzle Kit and the development seed reject pooled Neon endpoints.

| Variable | Scope | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Administrative shell or local `.env.local` | Direct Neon connection for Drizzle Kit migrations, Studio and development seed data |
| `DATABASE_URL_POOLED` | Server runtime | Pooled Neon connection with the `-pooler` host for application queries over HTTP |

Use separate Neon branches and roles for development, preview and production. Copy the direct and pooled connection strings for the **same development branch** from Neon, preserving TLS options. Set them locally in the ignored `.env.local`. Check for overriding shell variables before running administration commands. Keep the direct URL out of Cloudflare, client bundles, public variables and build configuration.

### Migrations and development seed

1. After changing `src/db/schema`, run `bun run db:generate` offline. Review the SQL and commit it with its journal and snapshot in `drizzle/`. Never edit an applied migration.
2. Verify the direct URL points to a disposable development branch. Review pending migrations for data loss before running `bun run db:migrate` on that branch. The initial migration creates four tables, constraints and indexes. Migration `0001_owner_access` adds `tree_owners` and `owner_rate_limits`. Migration `0002_guest_contributions` adds optional unique invites, unique guest and retry digests, and `sealed_greetings`. Existing trees remain private. Migration `0003_overflow_gifts` labels existing placements as hanging and permits null slots only for guest gifts. It leaves existing IDs, slot assignments and greeting links intact. Migration `0004_christmas_reveal` generates the tree’s season timestamp and adds nullable first-open timestamps without marking any existing greeting as read. Legacy trees have no owner grants. Never assign access by ID.
3. Run `ORNAMI_DB_TARGET=development bun run db:seed` on that same development branch. Repeating it updates theme and ornament metadata from the existing catalog while preserving availability and placements. The flag acknowledges your target and cannot verify the remote branch for you.
4. Optionally run `bun run db:studio` locally against that development database. Studio can modify records.

Startup, build and deployment never migrate or seed. Production schema changes require separate approval, a reviewed migration plan and a verified target. Never run the development seed there.

### Public invites and sealed greetings

Open **My trees → Invite friends → Create invite link**. Share the link or the 12-character public code. **Join a Tree** accepts grouped codes. Regeneration or disabling revokes the old link immediately for subsequent requests. Owners can refresh received ornaments and remove ordinary hanging contributions, which permanently deletes the corresponding greeting. Owners cannot individually remove received gifts, including guest-sent floor presents. Explicit whole-tree deletion still removes all related data.

Visitors need no account. Pick a keepsake, personalize the wrapping, write up to 500 characters, optionally add a name and confirm. The public response includes only the name, theme ID, glow, slot layout, available designs, ornament models and positions, gift count, capacity status, widget key and browser-specific contribution status. Both APIs use private, no-store responses. The owner also sees sender names and timestamps. The public and management summaries never contain greeting text. It is stored as text in a separate table with a UTC instant for December 25 at midnight in Manila for the tree season. Sealing is enforced by application access controls. Keep database access restricted and SQL parameter logging off.

**Leave a Gift** is available from the first visit. Gifts do not occupy branch or floor slots. Previously received hanging greetings remain attached and follow the same reveal rules. Drafts live only in memory. A refresh clears unsent text.

The default tree has 42 branch and eight floor slots. The original floor decorations remain attached to their slots. In `src/features/tree/ornaments/gifts.ts`, `limits.visibleGifts` caps visible boxes at 12 including those original floor decorations. Counts include stored gifts beyond the rendered group. `limits.greetings` allows 200 guest contributions across both kinds. Owner decorations consume visual spots only. Removing an ordinary hanging greeting frees capacity. Each gift retains its catalog reference, independent greeting and Manila Christmas timestamp.

The Neon HTTP transaction first locks the tree row, then checks the current invite, enabled layout and persisted guest count in a fresh statement. The placement and greeting insert together. A conflict refreshes the tree. Unique per-tree digests limit retries and repeated contributions while the placement exists. The 30-day anonymous browser cookie is a best-effort limit. Clearing cookies or switching devices can bypass it. Shared 15-minute limits allow 180 visits and 30 submission attempts per source, 10 attempts per browser and 100 verified attempts per invite. Submissions require both Turnstile keys and a valid hostname-bound proof even in development.

### Christmas Day opening

Open **My trees**, choose a tree and select **Read greetings** if the editor is active. Before Christmas, the collection shows sealed items and a Manila countdown. After the server confirms eligibility, choose a glowing ornament or present, or filter the list by unopened greetings or gifts. The list includes every gift beyond the 3D display budget and works without WebGL. A check mark indicates a previously opened greeting. Close the card to return to the same tree.

PostgreSQL generates `trees.reveal_at` from the stored season at December 25 midnight in `Asia/Manila` (December 24 at 16:00 UTC under current rules). Instants use `timestamptz`. New contributions copy the tree instant. Both the tree time and the greeting’s own time must have arrived, preserving any later restriction on an existing greeting. There are no unlock jobs or owner date settings. The countdown uses elapsed time since a server sample and refreshes at zero and on foregrounding. Browser time cannot grant access.

The owner-only `readGreeting` command checks the active session, placement membership and both timestamps in the single-row read. Once the client receives the card, `acknowledgeGreeting` independently repeats those checks and preserves the first `opened_at` on retries. A failed read leaves the greeting unopened. If receipt confirmation is interrupted, reopen the item to reconcile state. The UI keeps text in the open dialog only. Neither operation uses shared caches. Keep response bodies, request data and SQL parameters out of logs and analytics.

For development verification, use isolated synthetic trees for future and elapsed seasons. Run `bunx vitest run src/features/reveal/reveal.test.ts` for the database boundary and permission matrix, then `bunx playwright test tests/reveal.spec.ts` against the built local Worker for countdown, recovery and keyboard/touch coverage. Never change a real tree’s season to test unlocking.

### Worker deployment configuration

Use the existing `ornami` Worker. The project uses typed `cf/config` with vinext’s KV data adapter, Images optimizer and RSC/SSR environments. The previous upload could omit the site key, emit a blank trusted origin and leave namespace selection implicit. A successful Vite bundle does not reconcile those values with an existing Worker. Stop at any remaining configuration difference. Never force an upload.

#### Build variables

In **Workers & Pages → ornami → Settings → Build**, review the repository, build branch and trigger settings. Set the production branch to `main` and root to the repository root. Review **Build variables and secrets** for each trigger. Runtime settings alone do not populate a build. See [Workers Builds configuration](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/) and [build branches](https://developers.cloudflare.com/workers/ci-cd/builds/build-branches/).

| Build variable | Production | Native Preview |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | `https://ornami.rackhold.workers.dev` if confirmed as canonical, otherwise the exact authorized custom origin | Exact approved HTTPS origin of this Preview from the Previews tab |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Existing public site key of the production widget | Separate public site key authorized for that preview hostname |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | `report@ornami.xyz` | Same approved public address |
| `VINEXT_KV_PRODUCTION_ID` | ID currently bound to production `VINEXT_KV_CACHE` | Same ID for comparison only |
| `VINEXT_KV_PREVIEW_ID` | Omit | Distinct, existing nonproduction namespace ID |
| `PREVIEW_NEON_BRANCH_ID` | Omit | Independently verified nonproduction Neon branch ID starting with `br-` |

Use lowercase HTTPS origins without paths, credentials, query or fragment. A single trailing slash is accepted and preserved to match the runtime binding. Under **Turnstile → Widgets**, match the public site key and hostname allowlist to each target. Confirm exact equality with production **Settings → Variables and Secrets** for the origin and site key before uploading. These two public values are also emitted as Worker text bindings. Support email is build-only. Never enter private values in public fields.

Under **Settings → Bindings → Production**, locate `VINEXT_KV_CACHE` and follow its namespace. In **Storage & databases → KV** copy the namespace ID corresponding to that exact name. Verify the account, namespace name and 32 hexadecimal characters. Repeat for the approved isolated preview namespace. A name, binding label or Worker ID cannot substitute for a namespace ID. Stop if either mapping is uncertain. Never create, replace, flush or remove production storage for reconciliation.

#### Exact dashboard changes for the current shared build settings

On 22 December the dashboard showed one empty **Builds → Variables and secrets** list, branch `main`, root `/`, no build command, production command `bun run deploy:vinext` and version command `bunx @vinext/cloudflare previews deploy`. The branch check failed before upload with `Missing build setting NEXT_PUBLIC_APP_URL`. The runtime widget key is present, but runtime values cannot fill this build list.

Keep the branch, root and empty build command. Use only the variable names in `.env.example`. For a shared build environment, supply the public URL and widget key directly in each command. Replace the angle-bracket placeholders with the approved public values from the table before saving.

1. Set `NEXT_PUBLIC_SUPPORT_EMAIL`, both KV IDs and `PREVIEW_NEON_BRANCH_ID` in **Builds → Variables and secrets**. The production binding `VINEXT_KV_CACHE` links to `ornami-vinext-kv-cache`. Copy its existing ID there. Obtain an independently approved nonproduction namespace ID before retrying.
2. Scope the **Version command** to the approved Preview hostname. A fixed URL cannot serve multiple branch hosts. Use per-branch settings if the hostname varies.

```sh
NEXT_PUBLIC_APP_URL='<preview-https-origin>' NEXT_PUBLIC_TURNSTILE_SITE_KEY='<preview-public-site-key>' bun run preview:vinext
```

3. Only after production release approval, set the **Deploy command** to

```sh
NEXT_PUBLIC_APP_URL='<production-https-origin>' NEXT_PUBLIC_TURNSTILE_SITE_KEY='<production-public-site-key>' bun run deploy:vinext
```

If using independent trigger environments, set the three canonical public names directly per trigger and use the shorter commands below. Never put the pooled URL, Turnstile secret, Resend key, or sender credential in this shared list. See the [read-only inventory](docs/cloudflare-release.md#dashboard-evidence) before reconciling any runtime settings.

#### Runtime secrets

Under **Settings → Variables and Secrets**, compare names under **Production** and **Previews Base** separately. Verify existing previews individually under **Previews**. Use [Cloudflare’s Preview configuration guidance](https://developers.cloudflare.com/workers/previews/configuration/). Never import production values into previews. Use Secret type for every item below, including the sender. Keep all of them out of build variables.

| Runtime binding | Production | Preview |
| --- | --- | --- |
| `DATABASE_URL_POOLED` | Production Neon pooled URL | Absent |
| `PREVIEW_DATABASE_URL_POOLED` | Absent | Isolated pooled URL matching the branch pin |
| `RESEND_API_KEY`, `RESEND_FROM_EMAIL` | Approved verified sender and restricted key | Separate sandbox key and sender with delivery restricted to testers |
| `TURNSTILE_SECRET_KEY` | Production widget’s secret | Preview widget’s secret |

The config derives `ORNAMI_DATABASE_MODE`, emits the preview branch pin only for previews, and retains `ASSETS`, `IMAGES` and `VINEXT_KV_CACHE`. The server rejects missing or mixed bindings and checks the connected Neon branch before preview application queries. A matching pin cannot establish that the chosen branch is nonproduction. Verify it independently. Never bind either direct URL. A declared secret has no value baked into the output. Missing settings, authentication failures and mismatched targets require distinct checks. Compare names first, then verify provider access and hostname or branch identity with synthetic data. Do not print environment contents, tokens or complete generated configs.

#### Commands and safeguards

- Leave the separate build command empty when using the commands below. Both rebuild via vinext. If a build step is required, use `bun run lint` and let the deployment command build. Keep production triggers paused until separately authorized.
- The **Preview command** is `bun run preview:vinext`. It calls `vinext-cloudflare previews deploy` with native `isPreview` and `cf previews deploy`. Do not substitute a production deploy with a mode flag. Use isolated trigger values. If settings are shared, create separate trigger scopes or supply the preview values in the preview job before invoking the command. Leave automatic previews disabled if separate values or a stable authorized origin are unavailable.
- The **Deploy command** is `bun run deploy:vinext`. [Workers Builds](https://developers.cloudflare.com/pages/migrate-to-workers/) supplies `WORKERS_CI=1` and `WORKERS_CI_BRANCH`. With both present, the command uses the validated target. Only main can release. Other branches and explicit previews use native Preview uploads. For an explicitly approved manual release only, use a clean reviewed main checkout outside CI and run `ORNAMI_RELEASE=production bun run deploy:vinext release`. Outside Workers Builds the bare command is refused. Extra flags are always rejected. Never store the release flag in build settings.
- Workers Builds supplies `WORKERS_CI_BRANCH`. Non-main branches, native Previews and `ORNAMI_PREVIEW=1` override release intent. A conflicting checkout blocks production. Ordinary local builds require no KV IDs. Unclassified local output uses local KV, preview database bindings and a nonproduction Worker name. A non-native preview-mode build is for inspection only. Do not upload it. Use the native preview command for all Preview uploads.
- For an offline build inspection with approved preview build variables set, run `CLOUDFLARE_PREVIEW_BUILD=true bun run build:vinext`. Check `.cloudflare/output/v1/config.json` for `buildContext.isPreview=true` and `workers/default/worker.config.json` beneath that directory for the Worker name, expected text and KV bindings and secret declarations. No deploy command is needed. Run `bun run typecheck` afterward.
- For local Workers development omit release and CI flags and use the localhost origin matching the port. To exercise data on the local Worker provide `PREVIEW_NEON_BRANCH_ID` and `PREVIEW_DATABASE_URL_POOLED` for the same development branch. Keep production credentials out of this environment. For ordinary Next development use local `DATABASE_URL_POOLED`. Only development administration uses `DATABASE_URL`.

### Runtime and tests

Run `bun run start:vinext` after a local Worker build. For browser-only fixtures with no database, use an inert preview URL such as `PREVIEW_DATABASE_URL_POOLED=postgresql://test@preview-pooler.invalid/test` and disabled email credentials. Use only the isolated branch for live tests. Neither Worker nor Next initializes a database connection at import.

`src/features/tree/persistence` contains selectors and commands. Trees store a season, theme and versioned list of enabled slot IDs. The default uses all 42 branches and eight floor positions. A subset can restrict a layout. Geometry stays in the existing renderer. Each placement stores its tree, catalog ID and deterministic slot. The unique tree/slot constraint resolves competing writes. Handle `slot_taken` by reloading the tree before retrying. Keep the last confirmed client state on failures and keep database errors private.

Run `bunx vitest run` without credentials. The integration suite runs migrations and seeds against an isolated in-memory PGlite PostgreSQL instance, including overlapping service calls on its single connection. A separate mocked fetch checks the Neon HTTP request. Neither test uses a remote database.

Owner integration tests apply the checked-in migrations to PGlite and mock delivery. The browser tests mock guest and owner API responses and guest Turnstile so they do not create real trees. For a live development check use a confirmed non-production branch and authorized test mailbox. Create a temporary tree, verify its email, add a decoration, restore access from another browser and confirm the original session is denied. Delete only that temporary tree through settings. Avoid screenshots of codes or token links.

## Verify a change

```sh
bun run lint
bun run build
bun run build:vinext
bun run typecheck
bunx vitest run
bun run start
```

Typecheck runs Next type generation before TypeScript to restore route declarations after vinext. With the production server running, use a second terminal for browser tests.

```sh
bunx playwright install chromium
bunx playwright test
```

With Google Chrome already installed, skip the browser download and use `PLAYWRIGHT_CHANNEL=chrome bunx playwright test`. Set PLAYWRIGHT_BASE_URL to test a different preview URL. The Chrome suite covers four viewport widths, navigation, focus, motion, mouse and touch gestures, WebGL fallback context loss, one-tap additions, moving, removing, undo and reset. The 3D tests allow software WebGL in headless Chrome.

## Opened gift GIFs

Under **Read greetings**, choose **Make a gift GIF**. The picker lists only opened gifts with sender approval. If none qualify, it explains why. Select up to 20 gifts in playback order, preview the animation or review the text, then download the looping 540 × 960 GIF. For a personal copy including older or private gifts, select **Private GIF**. Changing modes clears the selection. Private copies are marked on each frame and must not be shared. Downloads are not encrypted. Approved greetings appear in full and can contain identifying details even without sender labels. It stays on the device until the owner shares it. Each batch rechecks the session, tree, reveal times, consent and opening records. Requires the existing migration 0007.

## Production rollout

Apply migration `0007_wish_consent` before deploying the wish editor. It adds `sealed_greetings.allow_sharing` with a default of false. Previously sent greetings remain private. A guest can opt in when sending a new gift. After opening it, the owner can preview and export a single wish locally. Ordinary tree exports never include wishes.

Release approval, production database changes and production secret changes are separate steps. No build, startup or deployment command applies migrations.

Follow the [Christmas 2026 launch checks and rollback procedure](docs/launch-2026/README.md). Review migrations 0000–0007. Apply the additive `0006_guest_finishes` migration before deploying the personalized guest editor. It adds nullable `tree_ornaments.finish` JSONB. Existing rows need no backfill and keep their catalog colors or theme wrapping. Only after explicit production approval use the direct `DATABASE_URL_PRODUCTION` in a separate administrative shell and run `ORNAMI_DB_TARGET=production bun run db:migrate:production`. Production runtime uses only `DATABASE_URL_POOLED`. Provision both enabled themes and all nine matching ornaments separately. Never use development seed scripts on production.

### Check and initialize the production catalog

Migrations create the catalog tables. The separate initializer inserts missing definitions only. It never runs on startup, deployment or migration. Use the reviewed revision in an administrative terminal. Load the direct Neon URL as `DATABASE_URL_PRODUCTION` from secret storage. Confirm the production branch ID and database name independently in Neon and verify that the Worker's `DATABASE_URL_POOLED` targets the same pair. Do not derive the expected target from the connection you are checking.

Replace the example arguments with those independently verified values. The first command only reads catalog and target status. If the direct URL is already in an ignored local file, replace `bun run` with `bun --env-file=.env.local run`.

```sh
ORNAMI_DB_TARGET=production bun run db:catalog:production check br-REPLACE-ME neondb
```

Review each reported ID. A successful check means the query ran, not that every item is usable. Stop on target mismatch, unexpected disabled entries, profile or model mismatches, or query failure. Investigate those separately. Confirm a restore point and obtain explicit owner approval for the inserts before running the following write.

```sh
ORNAMI_DB_TARGET=production bun run db:catalog:production apply br-REPLACE-ME neondb
```

Both target checks must match, including the check inside the atomic insert. An empty catalog gains two enabled themes (Paskong Pinoy and Capiz Christmas) and nine enabled ornament models. Existing IDs, metadata, disabled entries and placements are untouched. Repeating the operation on a complete catalog inserts zero rows. Run the read-only check again after any interruption. Verify the expected available IDs and confirm both options appear at `/trees?new`. If the UI still shows no themes, verify Worker binding selection and the owner home response before considering further changes. Do not delete catalog rows referenced by trees.

Complete the [release verification checklist](docs/cloudflare-release.md) before enabling any deploy trigger. Use separate approval for migrations, configuration changes and deployment.

## Project layout

- `src/app` contains the root layout, routes and shared design tokens.
- `src/features/owner` contains the request boundary, accountless credentials, recovery and management UI.
- `src/features/landing` owns the landing experience, including the server-rendered SVG tree and client dialogs.
- `src/components/ui` holds reusable shadcn primitives.
- `tests` contains Playwright browser checks.

Future features must preserve registration-free participation. The public invite code must never grant owner access. Only the owner may receive greeting contents, and only after the server verifies the designated Christmas Day reveal.

### Sharing a tree

In **My trees**, enable an invite under **Invite friends**, then choose **Share tree**. Rotate the tree before opening the dialog to choose a view. Story (1080 × 1920) and square (1080 × 1080) PNGs are composed locally with the public name, visible decorations and public invite address (or the code if the address is unavailable). After the server’s Christmas reveal instant the invitation becomes a celebration. Private messages and sender details are excluded. No upload or database migration is required.

The browser needs WebGL for personalized images. Copy the invite even if capture fails. File and URL sharing depend on device support and a secure context. For Stories, download the PNG and add the copied link manually with the app’s link sticker. Regenerating or disabling an invite invalidates its code, but cannot recall downloaded cards or previews cached by other platforms.

Set `NEXT_PUBLIC_APP_URL` to the same trusted origin at build and runtime. Public links use this origin, never the owner page URL. Crawlers receive a static 1200 × 630 Ornami image with the active tree’s public name. Invalid and disabled codes use generic metadata. Run `bunx playwright test tests/sharing.spec.ts` against the configured preview to check both PNGs and sharing fallbacks. The native share sheet is simulated in automated tests.

## Languages and cultural context

English is the server-rendered default and missing-copy fallback. The browser suggests Filipino on first use for `fil` and `tl` locales. The Language / Wika selector saves only an explicit choice in the one-year `ornami-lang` cookie. Neither the public invite path nor any database key changes. Public tree metadata reads the saved choice on the next request. Anonymous crawlers see English by default.

Use `useLanguage()` for interface copy in client components and `Text` in server-rendered pages. Add Filipino strings in `src/features/i18n/messages.ts`. The longer privacy notice loads separately on its own route. Keep names, greetings, codes and identifiers outside translation functions. Cards receive a locale alongside the existing allowlisted public fields. The expandable traditions guide explains local names without changing the models.

The public tree response includes only the tree-level opening date for time display. The interface formats that instant in Manila and the browser time zone. The existing server checks still control each greeting. Run the locale unit tests and guest and sharing browser suites when changing labels, date formatting or export layouts.

## Private activity metrics

Run `bun run analytics` from the repository root for development. To view production totals with authorized read access, use a direct, preferably read-only Neon connection in the ignored `.env.local` under `DATABASE_URL_PRODUCTION`, then run `ORNAMI_DB_TARGET=production bun --env-file=.env.local run analytics --production`. Alternatively select the intended branch in Neon SQL Editor and run [the read-only report](scripts/analytics.sql). No app endpoint, tracking SDK, migration or analytics key is required.

The first row covers all retained data, followed by 30 Manila calendar days including today. Receiving trees are counted once per period. Each greeting counts once, split into hanging decorations, legacy floor gifts and wrapped gifts. Legacy decorations without a greeting are excluded. First opens use the first owner acknowledgement date, so daily opens can exceed daily contributions. Deletions affect future reports. These are product counts, not visits or unique people. Keep results internal, especially small counts. The command prints totals without saving a report. Avoid redirecting results to public CI logs.

## Verification and recovery link checks

Production Workers Builds and the production Worker's public URL binding must both use `NEXT_PUBLIC_APP_URL=https://ornami.xyz` when serving that domain. The email sender address is independent. Requests must originate on the configured site. Local trees use their local URL and database. Preview uses the isolated preview origin. Production mail rejects localhost. Never substitute domains in an existing private link. Request a fresh link from the site where the tree was created.

## Assisted recovery

See the [operator guide](docs/assisted-recovery.md) for owners who never enrolled an email. Require independent evidence of ownership before starting verification. Public tree information alone is insufficient.
