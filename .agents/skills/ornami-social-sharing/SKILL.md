---
name: ornami-social-sharing
description: Use whenever implementing or changing Ornami social sharing, public invite links, story cards, shareable tree images, link previews, or Christmas recaps.
---

# Ornami social sharing

## Define the audience before capture

- Build the canonical invite URL from the configured public origin and public invite code. Never copy the current owner URL, session state, recovery parameters or private fragments.
- Use an explicit public field list for links, preview metadata and crawler images. Include Ornami branding, a public tree name, ornament count and public invite information. Substitute a neutral label if a name is private. Return the same public preview regardless of session.
- Exclude credentials and recovery tokens from all pixels, URLs, filenames, share text and metadata. Omit personal information and greetings by default. Only an authorized owner may explicitly select specific permitted details for an individual export. Locked greetings remain unavailable. Show the exact export for confirmation and reset selections when the tree or owner changes.
- Keep personalized exports local and out of public previews and shared caches. Never capture a full owner screen. Render approved scene elements without private labels, dialogs or hidden overlays.

## Compose the card

| Surface | Output pixels | Framing |
| --- | --- | --- |
| Story | 1080 × 1920 | Reserve top and bottom overlay space and side insets. |
| Square post | 1080 × 1080 | Center the silhouette and keep the invite clear of edge crops. |
| Link preview | 1200 × 630 | Keep the name and focal point readable in a small cropped thumbnail. |

Preserve the current 3D tree’s ornaments, theme, lighting and camera angle. Fit each aspect ratio without stretching or clipping the topper. Render a fresh frame to a dedicated target when necessary and restore any temporary camera or renderer changes. Use the existing Ornami mark, typography and palette. Check long names and safe margins against representative interface overlays.

Prefer client-side Canvas for user exports. Await model and texture readiness, image decoding and the actual fonts used before measuring text and drawing. Use origin-clean assets. On a missing asset, timeout or failed capture, offer retry or a clearly identified public fallback. Prevent incomplete, blank or stale exports.

Generate one requested size at a time at exact pixel dimensions, independent of device pixel ratio. Encode a PNG Blob, release temporary buffers, render targets and object URLs when finished, and avoid a permanent increase in GPU memory. Provide a public image URL usable by crawlers without client JavaScript or owner cookies.

## Deliver and verify

Prepare the file before the share gesture. Feature-detect Web Share and check file support with navigator.canShare when available. Invoke sharing from a user action. Offer PNG download and copy-link independently, with selectable public text if clipboard access fails. Treat cancellation as cancellation. Never claim a direct Instagram or Facebook Story post or infer publication from a share sheet.

Test the following with synthetic fixtures and report actual browser coverage.

- On mobile Safari and Android Chrome, check all three dimensions, readable margins, orientation changes, repeated export, PNG download and current camera composition.
- Exercise file sharing, URL-only sharing, missing APIs, cancellation, denied clipboard access and manual copy.
- Delay fonts and textures, fail an image request, simulate a cross-origin canvas restriction and change trees during generation. Verify recovery without leaking the previous image.
- Inspect the pixels, file metadata, URLs, text and unauthenticated preview for synthetic private markers. Compare guest, owner, explicitly selected and deselected exports. Confirm locked text and credentials never appear and private selections never change the public preview.
