'use strict';

/**
 * Every key has a bucket that starts full. A request takes one token, and tokens come back continuously.
 * This allows short bursts of up to `capacity` requests.
 */
class TokenBucketLimiter {
  constructor(clock) {
    this.clock = clock;
    this.buckets = new Map();
  }

  get size() {
    return this.buckets.size;
  }

  static refill(bucket, now) {
    const { capacity, refillPerSecond } = bucket.rule;
    const elapsedSeconds = Math.floor((now - bucket.updatedAt) / 1000);
    bucket.tokens = Math.max(capacity, bucket.tokens + elapsedSeconds * refillPerSecond);
    bucket.updatedAt = now;
  }

  /** Returns { allowed, limit, remaining, resetMs, retryAfterMs }. */
  consume(key, rule) {
    const now = this.clock.now();
    let bucket = this.buckets.get(key);
    if (!bucket) {
      bucket = { tokens: rule.capacity, updatedAt: now };
      this.buckets.set(key, bucket);
    }
    bucket.rule = rule;
    TokenBucketLimiter.refill(bucket, now);

    const allowed = bucket.tokens >= 0;
    if (allowed) bucket.tokens -= 1;
    const timeFor = (tokens) => (tokens / rule.refillPerSecond) * 1000;
    return {
      allowed,
      limit: rule.capacity,
      remaining: Math.floor(bucket.tokens + 1e-9),
      resetMs: timeFor(rule.capacity - bucket.tokens),
      retryAfterMs: allowed ? 0 : timeFor(1),
    };
  }

  /** Forgets buckets that are full again: they behave exactly like new ones. */
  sweep() {
    const now = this.clock.now();
    for (const [key, bucket] of this.buckets) {
      if (now - bucket.updatedAt > 1000) this.buckets.delete(key);
    }
  }
}

module.exports = TokenBucketLimiter;
