# Abuse controls and review

## Release checklist

1. Review migration 0007. Apply it first on isolated development infrastructure. Production requires separate approval, a verified restore point and the direct migration procedure in README. Existing invites remain active and contributions start unpaused. Rolling back the Worker also removes pause enforcement, so disable affected invites before a rollback.
2. In Workers & Pages → target Worker → Settings → Variables and Secrets, provision `ABUSE_HMAC_KEY` as a secret using 32 random bytes encoded in base64. Use independent values per environment and keep the same value across replicas. Supply a disposable value for local Workers. Only local Next development and tests without a database mode have a built-in fallback. Rotation resets identifying counters. Provider totals remain independent of the key.
3. Confirm trusted Cloudflare ingress, isolated Neon branches, separate Resend quotas and real hostname-specific Turnstile keys. Scope each provider key to the intended domain and disable link tracking. If environments share a provider account, split budgets so the sum plus other senders fits its actual quota. Test delivery and challenges on an isolated preview. Never forward client-supplied IP headers through an untrusted proxy.
4. Assign a named operator to check the queue and the mailbox linked at /privacy#support daily. Verify delivery to NEXT_PUBLIC_SUPPORT_EMAIL or the existing fallback before release. No automatic email is sent for reports.

## Policy

Edit `src/features/abuse/limits.ts` and run the gate before release. Windows start with the first accepted attempt except for UTC calendar budgets. PostgreSQL time governs expiry. Each upsert checks the current count under the conflicting row lock. A rejected attempt cannot extend the window. Limits apply across processes sharing that database and mode. An unavailable counter prevents the protected operation. Recovery responses stay generic even if background processing fails.

| Scope | Limit |
| --- | --- |
| Creation per source IP | 5/hour |
| Recovery per IP, normalized recipient, eligible tree | 10, 3, 3 respectively per hour |
| Private code per IP and per submitted candidate across IPs | 5 each per 15 minutes, including successful attempts |
| Verification and recovery link redemption | 15 per IP per action and 5 per submitted token per action per 15 minutes |
| Email enrollment | 15 per IP and 5 per tree per 15 minutes |
| Other owner actions | 240 per IP per action per 15 minutes |
| Combined delivery per recipient | 1 per 120 seconds and 5 per 24 hours, at most 4 verification attempts |
| Combined provider reservations | 80/day and 2,500/month UTC, verification capped at 60/day and 2,000/month |
| Invite metadata and visit API combined | 30 per IP per minute. A page can use both |
| Guest submissions including reports | 30 per IP and 10 per browser per 15 minutes before Siteverify |
| Verified contribution attempts | 5 per IP and tree per hour, 100 per tree per 15 minutes |
| Public reports | 12 per IP and 3 per browser per hour |
| Owner reports | 3 per owned tree per hour |
| Duplicate reports | 1 per reporter and target per 24 hours |

A private code identifies its own target. There is no public tree identifier in a recovery attempt. IP limits can affect shared networks. Clearing cookies changes browser identity. These are temporary safeguards, not proof of individual identity. Identifying keys are HMAC-SHA256 over the mode, scope and components. Raw addresses, cookies and token candidates stay out of the counter table. On average one in 64 checks deletes up to 128 expired entries. During quiet periods an operator can run `DELETE FROM owner_rate_limits WHERE until <= now()` on the intended database under its maintenance policy.

Recovery uses a generic 202 after origin, source and proof checks. Up to ten eligible trees share one fixed-content email, oldest expiry first. Request again later for additional trees. Live links are skipped and stay valid until consumed, superseded or expired. Only successful redemption replaces credentials. A failed dispatch can require waiting 15 minutes. Reservations count attempts, including ambiguous timeouts and earlier reservations when a later check fails. There is no automatic retry. Resend receives a digest-based idempotency key. See [Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys) and [Turnstile server validation](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/).

## Operator review

Use an independently authenticated named database login in an approved SQL console. No administrative HTTP route exists. Use separate non-owner roles for the application and reviewers. The Worker needs INSERT and SELECT(id) on abuse_reports and no report_history access. Reviewers need SELECT and UPDATE(status) on abuse_reports and INSERT(previous, decision, report_id) on report_history for the trigger. Grant no greeting or credential access to reviewers. Verify grants and inherited privileges before rollout. Never share the migration login.

```sql
SELECT id, tree_id, placement_id, category, description, status, created_at
FROM abuse_reports WHERE status IN ('pending', 'reviewed')
ORDER BY created_at LIMIT 50;

-- Bind the selected UUID, expected current status and decision.
UPDATE abuse_reports SET status = $3
WHERE id = $1 AND status = $2
AND ((status = 'pending' AND $3 = 'reviewed')
  OR (status = 'reviewed' AND $3 IN ('resolved', 'dismissed')))
RETURNING id, status;
```

A zero-row update requires refreshing the queue. The trigger records the database actor, old and new status and time atomically. Treat descriptions as untrusted plain text. Public reports include up to 500 characters of optional context. Owner reports include a category and reference only after authenticated opening. No message is copied. Removing a contribution leaves the report reference. Tree deletion cascades to reports and their history.

Triage threats and privacy incidents immediately with the designated operator. Verify context independently, dismiss unsupported reports and record reviewed cases as resolved after action. Never suspend or delete based on volume. Escalate any proposed intervention through a separate approval process. Do not request secrets or private greetings. Review closed cases weekly for manual deletion after 90 days, subject to approved holds. Delete the report to remove its history. Review stale open cases weekly.

In Workers Logs aggregate event names by scope. Watch limit, challenge_failed, invalid_credential, recovery_failed, email_attempt, email_failed, budget and reported. Compare maximum budget hits per UTC period with policy, investigate spikes and reconcile with provider totals. Keep log sampling in mind. Disable request bodies, cookies, SQL parameter logging and email link analytics. Never log descriptions or provider payloads.
