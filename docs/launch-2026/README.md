# Christmas 2026 launch review

**NO-GO as of December 23, 2026 (Manila).** Restore schema compatibility before sending visitors to the site. Keep the current session and private code if a tree was already created. Opening it again after repair avoids a duplicate tree.

## Findings by severity

| Severity | Finding and decision |
| --- | --- |
| Critical | Production lacks migration 0006. Both public and owner reads reference a missing column even for an empty tree. Guest writes also depend on it. Block launch pending migration and smoke checks. |
| High | The reported verification email failure is unresolved in production. The local Resend account lists ornami.xyz as verified. The earlier Worker configuration used ornami.app, which was absent from the verified results. Current Worker secrets and provider delivery records were unavailable. Check the active sender, key, origin and delivery before relying on email recovery. |
| High | No authenticated remote preview or production binding inspection. Check actual branch separation, restore readiness, Turnstile and the complete deployed workflow before release. |
| Medium | Anonymous browser limits are best effort. Shared networks can hit IP limits. Existing controls lack a global email budget and a recovery request can fan out to multiple verified trees. Monitor provider usage. Deferred abuse controls remain outside this change. |
| Medium | Fixed retained ornament buffers and misleading failure after an accepted contribution. Verify memory and keyboard behavior on actual phones. |
| Low | vinext warns about chunk size, ineffective dynamic imports, group timing names and uncertain route classifications. Local rendering and navigation worked. |

No critical authorization bypass surfaced in these checks. This is a scoped integration review.

## Incident evidence and corrections

Read-only Neon checks found the expected production branch and database with six matching journal hashes and timestamps through 0005, no finish column, a reveal timestamp column, two enabled themes and nine enabled ornament definitions. Development direct and pooled connections matched each other on a different branch with all seven migrations and the same counts. The owner previously confirmed the deployed pool target. The masked Worker binding was not independently read.

An isolated PostgreSQL fixture at 0005 reproduced SQLSTATE 42703 on owner open. The same session opened the same record after applying only 0006. Creation now probes the placement projection with a zero-row query before creating a tree, adding one database round trip on creation. On a later transient open failure, the handoff keeps the private code visible and explains how to retry in both languages. An email failure does not undo a committed tree. The email client trims configuration, identifies its HTTP client and returns safe errors. A successful guest submission now remains confirmed even if refreshing the public tree fails. Conflicts retain the draft.

The [English handoff](handoff-en.png) and [Filipino handoff](handoff-fil.png) use a fictional placeholder. Both fit the 390-pixel width after the retry error.

## Evidence

- Sequential local gate passed on the corrected revision. Ran `bun run lint`, `bun run build`, `bun run build:vinext`, `bun run typecheck` and `bunx vitest run` (81 tests in 13 files). A first build caught a TypeScript cast in the new WebGL test, corrected before rerunning.
- Development Neon HTTP with mock delivery passed creation, appearance reload, two concurrent redemptions with one winner, stale session read/edit/delete denial, independent second tree access and private code rotation. Deleted both synthetic trees and verified removal.
- Local vinext Worker with disconnected database bindings returned empty JSON on both owner and guest routes for invalid input (400) and unavailable storage (503). Responses had private no-store and CDN no-store headers. Browser tests use synthetic API fixtures and mocked challenges. They exercise the compiled UI separately from the database tests.
- Playwright passed 45 of 45 in Chrome and 45 of 45 in WebKit on the local Worker. An earlier WebKit run failed at a Chromium-only CDP call. The revised test uses CDP on Chrome and synthetic touch pointers on WebKit. Neither run used a physical mobile device.
- Coverage includes returning owners, creation, Capiz and Paskong Pinoy, personal finishes, companions, Simbang Gabi, invitations, recovery, guest conflict retries, overflow, full state, individual and grouped reveals, failed loads, disabled links and deletion. The guest browser test covers a 201 followed by a failed refresh, then reload.
- English and Filipino layouts include 320, 360, 390 × 844 and desktop viewports. Checked keyboard navigation, focus, 200% text reflow, touch rotation and pinch, reduced motion, context loss and 2D fallback. A literal scan found no missing Filipino entries for static tr, setError and setMessage strings in TSX. Dynamic translations, assistive technology and physical keyboards still warrant review.
- Story and square tests inspect actual 1080 × 1920 and 1080 × 1080 PNGs, scene pixels and public labels across backgrounds and languages. Sharing tests simulate native availability, cancellation, downloads, clipboard fallback and missing assets. Metadata uses a public name lookup. No real device share target or external crawler was exercised.

## Security, reveal and capacity

Tree and placement IDs use database random UUID defaults. Invites draw 12 random bytes mapped to 32 symbols (60 bits), normalize case and separators, reserve codes in PostgreSQL and retry collisions up to three times. Tests force collisions, revocation and retired code reuse. Private credentials use 32 random bytes and purpose-specific SHA-256 hashes. Owner cookies are host-only, Secure, HttpOnly and SameSite=Lax for 30 days. Protected actions check tree-scoped session hashes and expiration. Recovery replaces the previous session after proof, with single-use 15-minute email tokens. Tests cover cross-tree requests, replay, invalid sessions, CSRF and generic request responses.

Mutations check origin, host and JSON request headers. Existing shared database counters use 15-minute windows, including five creates per IP, three recovery requests per recipient and guest submissions limited by IP, browser and tree. Guest submissions require a cookie and hostname-checked Turnstile proof. Public responses omit credential hashes, sender details and messages. Owner listings omit message bodies. Reads and receipts separately check ownership, placement membership and both reveal timestamps. A receipt preserves the first opening time.

| Controlled PostgreSQL clock in UTC | Manila | Owner result |
| --- | --- | --- |
| 2026-12-24 15:59:59 | Dec 24 23:59:59 | Read and acknowledgement denied |
| 2026-12-24 16:00:00 | Dec 25 00:00:00 | Read eligible and first receipt recorded |
| 2026-12-26 12:00:00 | Dec 26 20:00:00 | Owner can reread with original timestamp. Anonymous access denied. |

Only the isolated database clock was shadowed. Other tests cover unopened gifts after Christmas, forged timestamps, an advanced browser clock in Pacific/Kiritimati, session replacement, cache isolation and missing permissions.

The default tree has 42 branch and eight floor slots. Owner decorations use physical slots only. A tree accepts 200 guest greetings, with up to 12 rendered boxes including fixed gifts. A row lock precedes the capacity check. The placement and greeting share one atomic write. Tests raced the final slot and greeting, rejected duplicates and rolled back a failed greeting. With 49 owner decorations the test persisted one hanging contribution and 199 overflow gifts. All 200 appeared in owner records. PGlite exercises competing promises locally, without simulating distributed Neon load.

## Rendering

[390 × 844 full tree preview](full-tree.png) uses synthetic data with 50 occupied slots, 150 overflow gifts and four visible overflow models. The collection represents the other 146. Local Chrome used mobile emulation at DPR 1, reduced motion, SwiftShader enabled, Simbang Gabi, varied finishes and a 2.2 second spin per configuration. Measured WebGL calls between clears and median intervals for 127 samples each.

| Companion | Draws per frame | Interval | Live buffers | Textures |
| --- | ---: | ---: | ---: | ---: |
| None | 39 | 16.5 ms | 146 | 7 |
| Aspin | 40 | 16.6 ms | 149 | 7 |
| Puspin | 40 | 16.6 ms | 149 | 7 |

All three submitted zero draws in 350 ms of rest. Six bauble add/undo cycles previously left 72, 74, 76, 78, 80 and 82 live buffers. Disposing geometry with its attributes attached held each cycle at 70. Identical finishes share instanced batches. Demand rendering, simple shadows and a DPR cap of 1.5 remain. Largest client chunk measured 973.51 kB (260.06 kB gzip). Landing tests keep WebGL out of the homepage. These measurements do not establish physical GPU memory, FPS on a phone, Worker CPU limits or production query latency.

## Release checklist and rollback

1. Record the active Worker version and bindings. In Neon verify the production branch, database and restore window. Confirm a recoverable point and rehearse recovery on a separate branch. Review the Drizzle journal against this checkout and stop on any mismatch. The command below applies **all pending migrations**. Proceed only if 0006 is the sole pending file and the owner explicitly approves.
   In the Neon SQL editor select the intended production branch and database. Compare the following read-only results with the checked-out migration journal and SQL hashes. Before repair expect six entries and no finish row. After repair expect seven entries and a nullable jsonb column.

   ```sql
   SELECT current_database(), current_setting('neon.branch_id', true);
   SELECT created_at, hash FROM drizzle.__drizzle_migrations ORDER BY created_at;
   SELECT data_type, is_nullable FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'tree_ornaments' AND column_name = 'finish';
   ```

2. From the repository root use the direct, unpooled production connection under DATABASE_URL_PRODUCTION in a private ignored .env.local. Keep the development URLs unchanged. After approval only, run

   ```sh
   ORNAMI_DB_TARGET=production bun --env-file=.env.local run db:migrate:production
   ```

   The reviewed SQL adds nullable JSONB tree_ornaments.finish. No backfill, reseed or companion migration is needed. Check all seven journal entries, column type and existing catalog counts. Retry opening the original tree with its current session.
3. Under Workers & Pages → ornami → Settings → Build verify main, the approved release workflow, NEXT_PUBLIC_APP_URL=https://ornami.xyz, authorized NEXT_PUBLIC_TURNSTILE_SITE_KEY, NEXT_PUBLIC_SUPPORT_EMAIL and VINEXT_KV_PRODUCTION_ID matching the existing VINEXT_KV_CACHE binding. Check ASSETS and IMAGES. Preview needs its own origin, widget, VINEXT_KV_PREVIEW_ID distinct from the production comparison ID and an independently verified PREVIEW_NEON_BRANCH_ID.
4. Under Settings → Variables and Secrets verify production DATABASE_URL_POOLED, TURNSTILE_SECRET_KEY, RESEND_API_KEY and RESEND_FROM_EMAIL as secrets. Keep direct migration credentials out of Workers. Check generated ORNAMI_DATABASE_MODE. Preview must have only PREVIEW_DATABASE_URL_POOLED for the verified branch, isolated sender credentials and its own challenge secret. Confirm the actual bindings before testing.
5. In Resend verify the exact sender domain and sending permission on the deployed key. Inspect the relevant delivery status without copying addresses or link bodies. In Workers Logs filter by ornami.mail.configuration, ornami.mail.delivery (HTTP status or transport) and ornami.owner.failure (missing_column or unavailable) after deploying the patch with approval. Avoid request bodies, raw exceptions, cookies, credentials or greeting text. Restrict log access and retention. Check [Resend errors](https://resend.com/docs/api-reference/errors) and [Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/).
6. Run an isolated deployed preview with real Turnstile, authorized test mailbox, separate guest browser, creation, recovery, contributions, reveal fixtures, exports and cleanup. Repeat touch and keyboard checks on iOS Safari and Android Chrome. Reassess GO only after these checks and approval. No production writes, deployment or secret changes occurred in this review.
7. If a release regresses, pause rollout and restore the previously verified compatible Worker version under Deployments with approval. Recheck bindings, owner access, public links and private cache headers. Leave the additive nullable column in place. If data integrity is in doubt, stop writes, restore to a separate Neon branch and reconcile newer contributions before any approved cutover. Never drop the column or blindly rewind live data.
