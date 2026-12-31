# Sample cases

Each case starts with a freshly started service. Run them all, or one by its number:

```bash
npm run samples
npm run samples -- 3
```

A response can contain more fields than shown here. Names in angle brackets are values from an earlier response.

## 1. A forwarded request

The bucket of the catalogue holds 20 tokens, and this request takes one.

**Step 1. Input**

```http
GET /api/catalogue
X-API-Key: web-key
```

**Expected output**

```http
200
x-ratelimit-limit: 20
x-ratelimit-remaining: 19

{ "items": ["bolt", "nut", "washer"] }
```

## 2. The fourth report within a minute

The limit is 3 per 60 seconds.

**Step 1. Input**

```http
GET /api/reports
X-API-Key: web-key
```

**Expected output**

```http
200
x-ratelimit-limit: 3
x-ratelimit-remaining: 2
```

**Step 2. Input**, 3 times

```http
GET /api/reports
X-API-Key: web-key
```

**Expected output**

```http
200, 200, 429
```

**Step 3. Input**

```http
GET /api/reports
X-API-Key: web-key
```

**Expected output**

```http
429
retry-after: 60

{ "error": { "code": "RATE_LIMITED", "details": { "retryAfter": 60 } } }
```

## 3. Clients have separate limits

web has used up its limit. partner has not, and its limit is 10.

**Step 1. Input**, 4 times

```http
GET /api/reports
X-API-Key: web-key
```

**Expected output**

```http
200, 200, 200, 429
```

**Step 2. Input**

```http
GET /api/reports
X-API-Key: partner-key
```

**Expected output**

```http
200
x-ratelimit-limit: 10
x-ratelimit-remaining: 9
```

## 4. The most specific route is used

Search has its own limit of 5.

**Step 1. Input**

```http
GET /api/catalogue/search?q=bolt
X-API-Key: web-key
```

**Expected output**

```http
200
x-ratelimit-limit: 5
x-ratelimit-remaining: 4

{ "items": ["bolt"] }
```

## 5. A similar path is not a match

/reports covers /reports/2025, but not /reports-old.

**Step 1. Input**

```http
GET /api/reports/2025
X-API-Key: web-key
```

**Expected output**

```http
200
```

**Step 2. Input**

```http
GET /api/reports-old
X-API-Key: web-key
```

**Expected output**

```http
404

{ "error": { "code": "ROUTE_NOT_FOUND" } }
```

## 6. API keys

A missing key, a deactivated key and a good key.

**Step 1. Input**

```http
GET /api/catalogue
```

**Expected output**

```http
401

{ "error": { "code": "UNAUTHORIZED" } }
```

**Step 2. Input**

```http
GET /api/catalogue
X-API-Key: old-key
```

**Expected output**

```http
403

{ "error": { "code": "FORBIDDEN" } }
```

**Step 3. Input**

```http
GET /api/catalogue
X-API-Key: web-key
```

**Expected output**

```http
200

{ "items": ["bolt", "nut", "washer"] }
```
