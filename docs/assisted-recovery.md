# Helping an owner who never added an email

**Stop if all you have is a tree name, invite code, screenshot or the claimant's new email address.** Anyone with a public link can see the tree. Verifying a new inbox only proves access to that inbox. Recovery gives the recipient control of the tree, including the ability to delete it and read greetings after Christmas.

This local tool is for a trusted operator with direct Neon access. There is no public admin route. No migration or Worker deployment is required. The operator makes the ownership decision. The tool records that decision but cannot authenticate the evidence or check an external support system.

## 1. Review the case privately

- First try the original browser, saved private code or verified email at [My trees](https://ornami.xyz/trees). Never ask someone to send you a private code, session cookie, greeting or recovery link.
- Record a support case with a numeric reference such as `CASE-123`. Confirm the person through an independent trusted channel and establish their connection to this exact tree. Use `prior-owner-record` for a trusted record linking the person to this tree that predates the loss, or `witnessed-creation` if you personally witnessed this person create this tree and can identify it unambiguously.
- Confirm their intended email through that same trusted channel. Document the review and approval privately. Decline if evidence is missing, contradictory or ambiguous. Never invent a case or guess from public details.

## 2. Find the tree without changing it

Use a private terminal at the repository root with Bun and dependencies installed. Inputs appear on screen. Avoid recorded sessions. Load secrets from a trusted local secret manager or an ignored environment file. Keep production credentials out of source control, browser code and chat.

For an isolated development lookup use the direct development `DATABASE_URL` and leave `ORNAMI_DB_TARGET` unset.

```sh
bun run admin:recovery find <development-branch-id> <database-name>
```

For production, verify the branch ID and database independently in Neon. Set `DATABASE_URL_PRODUCTION` to that database's direct connection. Keep the normal pooled runtime URL unchanged. Replace the example identifiers below with the confirmed values.

```sh
ORNAMI_DB_TARGET=production bun run admin:recovery find br-example neondb
```

Enter the exact tree name at the prompt. The lookup returns only tree UUID, season and creation time. Match the UUID against independent evidence. If there are duplicate names, never choose based on the name alone. No matches, too many matches or a target mismatch require further review.

## 3. Send one verification email

**This step writes to production and contacts the recipient.** Run only after explicit approval for that case. Set `NEXT_PUBLIC_APP_URL=https://ornami.xyz`, `RESEND_API_KEY` and `RESEND_FROM_EMAIL` in the local operator environment. Use a verified sender with link tracking disabled. Worker secrets are not automatically available locally.

```sh
ORNAMI_DB_TARGET=production bun run admin:recovery send br-example neondb
```

1. Check the displayed environment, branch and database. Enter the reviewed case number (for example, `123` or `CASE-123`). Both are recorded as `CASE-123`. Choose the applicable evidence category described above.
2. Enter the reviewed tree UUID and the approved recipient email twice.
3. Check the details. Type the exact approval phrase shown to proceed. Any other answer stops before enrollment. Type `cancel` at any send prompt to stop. Invalid fields prompt for correction immediately. If the two addresses differ, the tool asks for both again.

The command stages a pending address and sends a single-use, 15-minute verification link. It never prints the link or a private code. An accepted response means Resend accepted the request. It does not guarantee inbox delivery.

## 4. Send these instructions to the owner

> Open the first Ornami email within 15 minutes and select **Confirm my email**. Then go to **My trees → Restore access → Use a verified email instead**. Enter your email and select **Email me a link**. Open the second email within 15 minutes, check that you are on ornami.xyz and select **Restore my tree**. Save the new private code in a password manager. Never forward either email or send anyone your code.

Until recovery succeeds, the existing private code and owner session remain valid subject to normal expiry. Successful recovery replaces both. Greetings and their opening times are unchanged.

## Troubleshooting and audit

- **Ineligible** can mean the target is wrong, the tree is missing, an address is already enrolled, a different address is pending or a verification is still live. Do not clear records manually. Use normal email recovery for verified addresses. After expiry a reviewed request can retry the same pending address.
- **Delivery failed** means the new verification token was cleared. Check Resend delivery events and sender configuration before a reviewed retry. If an accepted message never arrives, check spam and provider status. Do not repeatedly resend.
- **Unconfirmed or interrupted** means a write or email may already have occurred. Check the case history and provider events before proceeding. An expired token cannot verify an address. Expiry alone does not erase the pending address.
- Audit entries in `~/.ornami/recovery.jsonl` contain timestamp, local OS username, case ID, evidence category, tree UUID and outcome. Protect this local file and apply your support retention policy. It is local to the operator and not tamper-proof. The CLI records verification requests, not subsequent normal user actions.
