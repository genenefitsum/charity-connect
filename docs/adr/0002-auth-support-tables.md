# 2. Auth support tables beyond the Chapter 4 data dictionary

- Status: Accepted
- Date: 2027-02-15

## Context

Chapter 4 §4.2.1.1 specifies the authentication mechanics precisely: a single-use code sent to
the telephone number and accepted only within its validity period (FR-005); a short-lived
access token with a longer-lived **refresh token that is bound to the device and is revoked on
sign-out, on pass-phrase change and on suspension** (FR-006, FR-007); and an **increasing delay
then a temporary lock** after repeated failures on the same number or address (FR-011).

The relational data dictionary (Chapter 4 §4.4.2, Tables 4.8–4.39) does not, however, define any
table in which to keep this state. There is nowhere to store a pending one-time code, nowhere to
record an issued refresh token so that it can later be revoked per device, and nowhere to count
failed attempts per number or address. The 32 tables model the donation domain; they do not
model the session machinery the same chapter describes in prose.

Implementing the described behaviour without storage is possible only by weakening it (a
stateless refresh token cannot be revoked per device on sign-out; an in-memory lock is lost on
every process restart and does not hold across more than one process). On shared cPanel hosting
the process is restarted by the application manager routinely, so an in-memory lock would in
practice not lock.

## Decision

We add three small support tables, owned by FM-01, that exist only to realise the authentication
mechanics Chapter 4 §4.2.1.1 already requires:

- **`otp_codes`** — a pending single-use code (stored only as a hash), its purpose, its expiry,
  its consumption and a failed-attempt count. Realises FR-005 and the reset code of FR-008.
- **`refresh_tokens`** — an issued refresh token (stored only as a hash), the device it was
  issued to, its expiry and its revocation. Realises the revocable, device-bound refresh token
  of FR-007; revocation on sign-out, pass-phrase change and suspension is a row update here.
- **`login_attempts`** — a failed-attempt counter and lock expiry, keyed by the telephone number
  or the network address. Realises the delay-then-lock of FR-011 durably.

They carry no donation-domain data. Their enums are server-internal and are **not** added to
`packages/shared`, because they never cross the wire to a client (the controlled vocabulary of
§4.4.2 is unchanged). The count of donation-domain tables remains 32; these three are
infrastructure.

## Consequences

- The behaviour of FR-005, FR-007, FR-008 and FR-011 is implemented exactly as the specification
  describes, and survives the process restarts of shared hosting.
- The database now has 35 tables in total: the 32 of the dictionary plus these three. The
  requirement-to-schema trace must note that these three back FM-01 mechanics rather than a
  Chapter 4 table, and this divergence is to be raised with the advisor (as the implementation
  plan requires divergences to be, not quietly absorbed).
- Secrets (the JWT signing secrets) remain environment variables, never rows; only hashes of
  codes and tokens are stored, never the values themselves.
