# Worker release verification · 22 December 2026

**NO-GO.** Generated output passed reconciliation with synthetic inputs. Read-only dashboard inspection confirmed outstanding configuration gaps. No successful hosted Preview or live credential verification yet. Follow the [configuration matrix and commands](../README.md#worker-deployment-configuration) and the [launch report and rollback plan](launch-readiness.md).

## Scope and diagnosis

Main contains #15. GitHub merged #16 into the launch branch after #15 reached main. This follow-up starts at the combined commit bfcd492. Review the deployment-only delta from that commit. A PR to main also carries the already reviewed localization.

Vite completed before upload. The former Worker config read build-time variables that were not present in the reported upload. It conditionally dropped the public widget and secret declarations, supplied an empty origin and requested KV without a namespace ID. The reported remote Worker already had an assigned namespace and public settings. Cloudflare’s drift protection stopped the upload. Neither a force flag nor re-creating the namespace is a safe reconciliation.

The installed versions were cf 1.3.0, vinext 1.4.9, @vinext/cloudflare 1.5.1 and @cloudflare/vite-plugin 2.2.2. The config callback reads native isPreview. The installed CLI distinguishes `previews deploy` (native Preview upload) from `deploy --preview` (mode selection). The release wrapper never forwards arbitrary flags or reuses old output. Vite's production build mode alone does not select production. The Cloudflare loader required an explicit .ts import, enabled in the no-emit TypeScript project. No change to the cache adapter, database services, runtime authorization, migrations or release infrastructure was needed.

## Dashboard evidence

Read-only inspection on 22 December confirmed the following. No Cloudflare settings were saved.

- PR #17 at f31e4ab failed in the native Preview deploy step with `Missing build setting NEXT_PUBLIC_APP_URL`. The build variable list was empty. The validator stopped the upload. Resolving this first error alone is insufficient. Supply every required setting in the [dashboard instructions](../README.md#exact-dashboard-changes-for-the-current-shared-build-settings).
- Production branch is main. Production bindings include Images and `VINEXT_KV_CACHE` linked to `ornami-vinext-kv-cache`. The dashboard exposed the existing namespace ID through that link. Keep the ID out of source and copy it into the production ID build input. The generated output test used synthetic IDs only.
- Production runtime listed `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `RESEND_API_KEY` and a legacy `DATABASE_URL_UNPOOLED` secret. No `NEXT_PUBLIC_APP_URL`, `DATABASE_URL_POOLED` or `RESEND_FROM_EMAIL` was listed. The new config supplies origin and database mode as text. The pooled URL and sender need separate, authorized secret provisioning. Never substitute the unpooled secret. Audit any legacy consumers and obtain explicit approval before retiring it. Do not automatically overwrite or delete it to resolve drift.
- Previews Base had empty runtime and binding lists. Confirm the individual Preview in addition to the base. Configure its isolated pooled secret, Resend sandbox credentials, authorized test widget secret and distinct namespace before retrying. Verify the branch pin from Neon independently. No secret contents were accessed.
- The CLI lacked an authentication token. The authenticated dashboard supplied inventory and the build diagnostic. The presence of a secret name does not verify its validity.

## Local evidence

- Sequential lint, Next production build, vinext build and typecheck passed. Vitest passed 69 tests across 12 files, including config selection, credential separation, private responses and reveal checks. Synthetic database tests used PGlite.
- Built two clean copies of the source with simulated main and native feature Preview contexts, deliberately distinct namespace IDs and synthetic public values. Inspected the build context and generated worker.config.json. Worker name, target, origin, public key, explicit namespace ID, secret declaration shapes and database isolation matched. The preview pin was present. The application origin appeared in the built client. Synthetic private markers were absent from both output trees.
- Local Chrome passed 35 tests including bilingual UI, social export, owner and guest flows and sealed greetings. Playwright WebKit passed 34 tests with the Chrome-only touch gesture test excluded. The browser suites use simulated services. No real Turnstile proof, Resend delivery, deployed data changes or physical-device tests were performed.


## Warnings

| Observation | Disposition |
| --- | --- |
| Largest client chunk 969.16 kB minified, 258.13 kB gzip | Local Chrome loaded zero chunks containing the WebGL renderer on / and one on /preview. Retain the lazy boundary. Measure cold load and frame timing on phones before launch. |
| Ineffective dynamic imports | Generated RSC layout references and vinext slot and default error shims also have static imports. They did not prevent bundling or pull the renderer onto the landing route. |
| CSS FILE_NAME_CONFLICT | Did not recur in the final builds. At 375px, two CSS resources loaded successfully, 117 top-level CSS rules were visible, body color matched #123e32 and no horizontal overflow appeared on /, /preview, /privacy or /trees. Recheck asset responses on the hosted Preview. |
| Unknown routes | vinext marked /, /preview, /privacy and /trees unknown during static analysis. All four were reachable locally. This classification is not an authorization or cache policy. |
| Blocked postinstalls | Bun listed workerd and several esbuild versions. The installed binaries built and served the local Worker. No scripts were globally trusted. Verify a fresh locked install on the deployment platform before allowing any individual script. |

## Owner release gates

Record evidence without secret values. Complete these gates before changing production traffic.

- [ ] Confirm the Cloudflare account, Worker, main branch, approved release revision and separate Preview command. Review manual approval controls before enabling release automation.
- [ ] Match all three public variables to the target. Confirm the production origin and existing public Turnstile key with the deployed Worker. Confirm Preview URL, approved widget and support inbox.
- [ ] Match the existing production KV ID by binding and namespace. Verify a different Preview namespace, the intended ASSETS and IMAGES bindings and the unchanged KV adapter. Stop on any discrepancy.
- [ ] Verify the four secret names per environment, production pooled Neon endpoint and restricted role. Confirm the preview branch ID against Neon and its isolated pooled endpoint. Reject cross-environment bindings. Check sandbox email routing.
- [ ] Compare production migration history with 0000–0005, preserve retired invites and confirm the two themes and nine stable models. The pending set is unknown. Verify a restore point, rehearse recovery separately and obtain explicit migration authorization before using the production command in README.
- [ ] Verify real Turnstile acceptance and rejection on authorized hostnames, Resend domain and sender, verification and recovery delivery to an approved test inbox, session replacement and replay denial.
- [ ] On an independently confirmed isolated Preview, rehearse creation, restore, invite, contributions through overflow, sealed and authorized reveal, downloads, language switching, unauthorized denial, asset and cache checks and scoped cleanup. Repeat on physical mobile Safari and Chrome. Check CPU, memory and sanitized monitoring.
- [x] Local English and Filipino regression tests passed. No change to the Manila reveal instant, sealed content policy or invite URLs.
- [ ] Confirm privacy and abuse response ownership, retention policy, rollback revision and release approval. Recheck the previously missing /trees and /ornami-preview.png assets after any approved rollout.
