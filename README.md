# API gateway

## Overview

Every request from outside passes through this gateway. It checks the API key, finds the service that is responsible,
limits how often each client may call, and forwards the request. Partners have contracts with their own limits, so the
counting has to be exact.

The services behind the gateway are simulated inside the process. All limiter state is kept in memory. Time comes from a
`clock` that tests control, so nothing here has to wait in real time.

`npm start` uses the example routes and clients in `src/config`. Try:

```bash
curl -i -H "X-API-Key: web-key" http://localhost:3009/api/reports
```

## What already works

- Recognising API keys and forwarding requests
- Counting requests per client for the administration
- A first version of both limiters

## Required changes

1. **Token bucket.** Bursts, refill and waiting times must follow the rules below.
2. **Sliding window.** The limit must hold for every period of the window's length.
3. **Limits per client.** Clients must not influence each other, and agreed limits must apply.
4. **Responses.** Status, body and headers of limited requests must be as documented.
5. **Memory.** The process must be able to run for months.

## Bug reports

**GATE-901: The catalogue limit does nothing.** A script sent hundreds of requests per second to `/api/catalogue` and was
never stopped.

**GATE-903: Blocked by somebody else.** A partner was refused on its first request of the day, while another client was
running an import.

**GATE-904: Our contract says ten reports.** The partner is limited like everybody else.

**GATE-906: Blocked for ever.** A client that goes on trying after reaching the limit of the reports API is never let in
again. Clients can also make one request more than the limit.

**GATE-908: "Retry-After: 60000".** Client libraries wait for hours. They also don't recognise the response as a rate limit,
because the status is 403.

**GATE-910: Search uses the wrong limit.** Requests to `/api/catalogue/search` count as catalogue requests, and
`/api/reports-old` reaches the reports service.

**GATE-912: Memory grows until the process is restarted.** We also noticed that a client's used-up limit is sometimes
suddenly full again.

**GATE-915: A deactivated key still works.**

## API

| Method and path | Header | Purpose |
|---|---|---|
| any `/api/<path>` | `X-API-Key` | Forwarded to the service that is published at `<path>` |
| `GET /admin/usage?clientId=` | `X-Admin-Key` | Totals per client and route; `clientId` is optional |
| `GET /admin/requests` | `X-Admin-Key` | The most recent requests, newest first |
| `GET /health` | none | Health check |

A forwarded request has the status and body of the service. The gateway's own errors look like
`{ "error": { "code": "...", "message": "..." } }`:

| Status | Code | When |
|---|---|---|
| `401` | `UNAUTHORIZED` | The API key or admin key is missing or unknown |
| `403` | `FORBIDDEN` | The API key has been deactivated |
| `404` | `ROUTE_NOT_FOUND` | Nothing is published at this path |
| `429` | `RATE_LIMITED` | Over the limit |
| `502` | `UPSTREAM_UNAVAILABLE` | The service failed |

They are checked in this order. Requests that end with `401`, `403` or `404` don't count towards any limit.

A limited request also has the waiting time in its body:

```json
{ "error": { "code": "RATE_LIMITED", "message": "Too many requests. Try again in 12 s.", "details": { "retryAfter": 12 } } }
```

Headers of every request that was counted:

| Header | Meaning |
|---|---|
| `X-RateLimit-Limit` | Token bucket: the capacity. Sliding window: the maximum |
| `X-RateLimit-Remaining` | How many more requests are possible right now |
| `X-RateLimit-Reset` | Seconds until the full limit is available again if no more requests are made |
| `Retry-After` | Only with `429`: seconds until the next request can succeed, at least 1 |

Seconds are whole numbers, rounded up.

```json
{ "data": [{ "clientId": "web", "routeId": "reports", "allowed": 2, "limited": 1, "lastRequestAt": "2025-06-01T10:00:00.000Z" }] }
```

An entry of `/admin/requests` has `at`, `clientId`, `routeId` and `allowed`.

## Configuration

```js
{ id: 'catalogue', path: '/catalogue', limit: { algorithm: 'token-bucket', capacity: 20, refillPerSecond: 5 } }
{ id: 'reports', path: '/reports', limit: { algorithm: 'sliding-window', max: 3, windowSeconds: 60 } }
{ id: 'partner', apiKey: 'partner-key', active: true, limits: { reports: { max: 10 } } }
```

## Rules

**Routes.** A route covers its own path and everything below it: `/reports` covers `/reports/2025`, but not `/reports-old`. When
several routes cover a path, the longest one is used. The order in the configuration doesn't matter.

**Limits.** They are counted per client and per route. `limits` of a client replaces only the values it names; the rest comes
from the route.

**Token bucket.** A new bucket is full. Each allowed request takes one token, and a request needs a whole token. Tokens return
continuously, not in steps: with 2 per second, half a token returns every 250 ms. A bucket never holds more than its
capacity. Refused requests take nothing and don't slow down the refill. If the clock jumps back, no tokens are added or lost.

**Sliding window.** At most `max` requests are allowed in any period of `windowSeconds`. A request at 10:00:00.000 with a window of
60 seconds counts until 10:00:59.999. Refused requests don't count.

**Limiters.** `consume(key, rule)` returns `{ allowed, limit, remaining, resetMs, retryAfterMs }`, where the times are in
milliseconds and `retryAfterMs` is 0 for an allowed request.

**Memory.** `sweep()` runs every minute. It forgets every entry that no longer makes a difference, and only those: sweeping never
changes which requests are allowed. `app.locals.rateLimits.size` is the number of entries. The log of recent requests keeps the last
`requestLogSize` entries (1000 by default). The totals are kept.

## Sample cases

[SAMPLE_CASES.md](SAMPLE_CASES.md) shows requests with their expected output. `npm run samples` runs them and shows the difference
between the expected and the received output.

## Running the project

Requires Node.js 20 or newer. Run these from this folder.

```bash
npm install
cp .env.example .env     # optional: only needed to change the port
npm start                # http://localhost:3009
```

```bash
npm test                 # everything
npm run samples          # the sample cases
npm run test:unit
npm run test:integration
npm run test:api
npx jest -t "part of a test name"
npm run lint
```

## What to submit

Suggested time: **90 minutes**.

- Resolve every bug report and complete every item under "Required changes". Some of the provided
  tests and sample cases fail today; all of them should pass when you are done.
- The tests and sample cases are examples, not the full specification. This document is the specification,
  and your work is assessed against all of it.
- You don't have to write tests. Leave the provided tests and `samples/` as they are.
- Keep what already works working, and keep the documented endpoints, status codes and the exports
  that the existing tests use.
- Leave your finished work in this folder. No build step or packaging is needed.
