---
name: ornami-christmas-reveal
description: Use whenever implementing or changing Ornami Christmas messages, locked ornaments, countdowns, reveal dates, or message-opening animations, including server authorization and season or timezone handling.
---

# Ornami Christmas reveal

## Resolve the instant

- Identify the tree’s designated Christmas season from its data or the creation flow. Use that season’s year, including when viewing older trees. If season selection is ambiguous, clarify it before assigning a date.
- Default to December 25 at 00:00:00 in Asia/Manila for that season. Resolve the local calendar date in the named zone, convert once and persist the UTC instant. Honor an explicitly designated reveal instant. Avoid machine-local parsing and hardcoded years.
- Compare trusted server time with the stored instant on each protected read or open. Allow time-based access at equality and later. Fail closed for missing or invalid reveal data. No cron job or background unlock is needed. Future scheduled notifications must remain independent of access decisions.

## Enforce privacy before rendering

- Keep the decision in server-side feature logic. Verify current ownership of the specific tree and the ornament’s membership before returning any private message. A public invite never grants reading rights, including after Christmas.
- Before release, return only allowed display metadata such as ornament appearance, lock state and reveal time. Exclude locked text, previews and attachments from browser responses, HTML, React Server Component streams, props, prefetched data and animation assets.
- Keep private messages out of public and shared caches at every stage. Bypass framework caching, vinext KV and CDN storage for private reads and use Cache-Control: private, no-store. Keep public representations safe for guests even after release.
- Derive eligibility independently of any opened marker. Recheck authorization and time on repeats. If first-open state is recorded, use an atomic transition that preserves the original timestamp and avoids duplicate side effects under concurrent requests. A retry must still allow an eligible owner to read the greeting.

## Countdown and opening

Use countdowns only as visual estimates. At zero or after resuming a background tab, request fresh server state. Keep the ornament sealed while pending, offline or denied. Let the owner retry. Show message content only after an authorized response. Support reduced motion and keyboard opening, and keep access independent of animation completion.

## Validation matrix

Use a controlled server clock, synthetic messages, multiple season years and separate owner and guest sessions. Assert against actual serialized responses and any stored opening state.

| Case | Expected outcome |
| --- | --- |
| Owner just before the UTC instant | Locked, no content delivered, no open recorded |
| Owner exactly at the instant and just after | Greeting available at both times |
| Guest, invite holder, wrong owner or expired session at any time | No message or opening mutation |
| Manila midnight versus UTC | December 25 at 00:00 in Manila corresponds to December 24 at 16:00 UTC for current seasons. Check both sides of this boundary with different browser zones. |
| Browser clock advanced, countdown skipped or tab resumed | Server decision remains authoritative |
| Prior season and future season viewed together | Each uses its own stored instant without rolling forward |
| Repeated or concurrent opens | Consistent content for eligible owner, at most one first-open transition |
| Owner read followed by guest request through the same cache path | No private data reused |
