---
name: ornami-security-review
description: Review Ornami designs, local changes or pull requests against the project's privacy, access, Christmas reveal and Cloudflare caching rules. Use for requested defensive security reviews, threat modeling or hardening guidance.
---

# Ornami security review

Start with AGENTS.md and the requested scope. For a PR, use gh-axi to confirm its base and head and read the diff. For a local branch, use the merge base with the requested target. For a design, identify actors, data and trust boundaries from the supplied material. State which revision or design you reviewed.

Keep the review read-only unless the user asks for fixes. Work from supplied artifacts, source and existing tests. Do not probe live services, reproduce exploits, access real greetings or secrets, or submit code to outside services. Redact sensitive values in evidence.

## Follow the data

For each affected operation, record who initiates it, which server decision permits it, what the response contains, and where copies may persist. Check only applicable controls. Distinguish preview copy from implemented operations. A planned service or installed dependency alone does not establish a data flow.

- **Invites and ownership.** Guests may contribute without registration. A shareable invite conveys no owner privileges. Check that owner access is scoped to the intended tree. Keep private credentials out of share links, analytics and logs. Recovery, when implemented, requires verified email and remains optional.
- **Greeting disclosure.** Only the authorized owner may receive message text, starting at the agreed Christmas Day instant. Check the server decision before serialization, including React Server Component payloads, metadata, prefetches and API responses. Record an unresolved timezone as a product question. A browser countdown is presentation only.
- **Shared storage.** Compare response caching with the vinext adapter in vite.config.ts and bindings in cloudflare.config.ts. Keep private responses out of shared caches, including VINEXT_KV_CACHE. Check which data is served as public assets. Treat future R2 objects according to their intended audience.
- **Service boundaries.** Keep Neon and Resend credentials in server-only modules. Check the names in .env.example and references in source without reading local secret files. Public configuration must contain no credentials.

## Review evidence

For reveal changes, look for local tests using synthetic greetings and a controlled clock. Before reveal, no reader receives the text. At and after reveal, only the matching owner receives it. Include guests, another tree's owner and cached responses in the expected outcomes. Mark missing test coverage separately from observed failures.

Report confirmed deviations first, with file and line, affected reader or data, expected and observed behavior, the smallest corrective change and a regression check. For design reviews, cite the relevant design decision instead. Separate unresolved questions from confirmed deviations. End with scope, checks actually performed and remaining limits. If no deviations are supported, say so within that scope.
