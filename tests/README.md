# Mutation recovery regression

Run from the repository root with Node 22 and installed project dependencies:

```sh
node tests/mutation-client.test.cjs
node tests/account-client.test.cjs
node tests/account-auth.test.cjs
npm run build
node tests/run-pilot-api.cjs
node tests/run-commercial-api.cjs
```

The API runner creates a new local D1 database under the system temporary directory, applies the repository SQL schema, starts the built Worker on port 9174, runs 64 checks and stops its server. The database remains available for local diagnosis. No production database, runtime credentials, real customer or real email delivery is used. Trusted identity headers are synthetic local fixtures; they are not a production authentication method.

Fault injection wraps the actual mutation transport around the local Worker. It covers failure before sending, loss of responses after a committed write, repeated confirmation, eight concurrent arrival retries, stale revisions, role isolation, sales onboarding, lead-to-delivery, invoice reconciliation, restore and pilot-start backups. Browser storage is simulated for reload and cross-tab tests. Real mobile rendering and browser reconnect events still require browser acceptance testing.

An unconfirmed operation is stored in browser local storage before submission. Reopening the same site in the same browser and account can recover it; clearing site data or moving to another device cannot recover an operation that never reached the server. Recovery never automatically replays a stored draft. It reads the receipt first; an explicit retry reuses the original operation ID. Definitively rejected drafts remain available for review or explicit discard. Financial and destructive operations require restarting their normal confirmation flow after a conflict.

Re-authentication regression: authentication or membership expiry keeps an unconfirmed operation recoverable. After a verified session in the same scope, old auth-rejection records are repaired without changing the request ID, payload or revision; business conflicts remain explicit. Session-expiry responses never trigger an automatic sign-in or credential retry.

## Commercial acceptance

`run-commercial-api.cjs` copies the built Worker into a temporary directory, applies all schema migrations to a fresh D1, and intercepts every outbound email request. Invitations, random email codes, verification, Cookie sessions, membership joins, permissions, appointments and billing use the actual application code and database. External email/Google delivery and physical devices are not represented as verified by this harness. The fake provider supports explicit rejection/uncertain delivery; its idempotency semantics are a controlled contract fixture. No production identity or database is used. The local test entrypoint refuses non-loopback hosts and requires a fixture-only binding. It is not referenced by the production Worker manifest. Test records and logs are written only to ignored work directories.

The account confirmation endpoint is read-only: it requires an existing valid session and a matching, consumed, unexpired email proof. Anonymous callers and other mailboxes receive false; no session or membership is issued by confirmation.
