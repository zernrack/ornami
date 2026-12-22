---
name: ornami-access-control
description: Use whenever implementing or modifying Ornami tree ownership, public invite codes, private owner or recovery credentials, owner sessions, authorization, or optional verified email recovery through Resend.
---

# Ornami access control

Keep tree creation and guest participation registration-free. Do not introduce traditional accounts, passwords or mandatory email. Treat ownership as specific to one tree.

## Authority and sessions

- Generate independent public invite codes and private owner credentials. Use the runtime’s cryptographically secure random generator for high-entropy credentials, session identifiers and recovery tokens. Never derive owner access from a public code or tree ID.
- Limit invites to permitted public views and guest actions. Issue private credentials only through the intended owner handoff. Keep them out of share links, public payloads, client storage, telemetry and logs.
- Bind an opaque session to its tree on the server. Set Secure, HttpOnly, an appropriate SameSite policy and a bounded lifetime. Prefer a host-only cookie. Rotate sessions on establishment and recovery, enforce expiration and revoke superseded access.
- At every protected backend operation, including Server Actions, resolve the current session, check ownership of the target tree and verify that any child resource belongs to it. Enforce these checks in server-side feature logic close to the data operation. Deny by default. Protect cookie-authenticated mutations against CSRF and allowlist writable fields.
- Return only explicitly public fields to guests. Even owners must satisfy the Christmas reveal check before receiving private greetings. Exclude secrets and private messages from public HTML, React payloads, errors and redirects. Set protected responses to Cache-Control: private, no-store and bypass shared framework, CDN and vinext KV caches.

## Optional recovery

- Require current ownership to enroll or change a recovery address. Confirm control of the new address before activating it. Send recovery links through Resend only to a verified destination for that tree. Keep provider secrets server-only.
- Generate a fresh token per link. Store only its cryptographic digest with purpose, tree, expiry and consumption state. Bind verification to the intended address. Use a trusted configured origin for links. Keep raw tokens out of logs, analytics and referrers.
- Avoid consuming links on a preview GET. On deliberate confirmation, atomically check purpose, scope, expiry and unused state and consume the token once. Rotate owner access and invalidate obsolete links and sessions on recovery.
- Give equivalent status, body and comparable timing for known, unknown and unverified destinations. Limit requests and redemption attempts by source and target across Workers. Use server-validated Cloudflare Turnstile when abuse risk warrants it. A passed challenge grants no ownership.

## Security acceptance tests

Use synthetic trees A and B, a controlled clock, isolated cookie jars and mocked email delivery. Check both returned data and durable state.

- Confirm allowed guest contributions and owner actions. Deny missing, expired or revoked sessions, invite-only owner requests, cross-tree resource IDs and cross-origin mutations. Confirm no unauthorized writes.
- Confirm cookie attributes and rotation. Compare public, owner and subsequent guest responses through the same cache path. Assert no shared reuse, credential disclosure or early greeting content.
- Compare recovery requests for verified, unknown and unverified addresses. Only the verified destination should receive a recovery message. Check throttling and failed or missing challenges when required.
- Reject wrong-purpose, mismatched, expired and replayed links. Race two confirmations and require exactly one success. Verify only digests are stored and old credentials fail after recovery.
