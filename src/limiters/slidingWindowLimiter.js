'use strict';

/**
 * Allows `max` requests in any period of `windowSeconds`. Remembers the time of every allowed request, so there is no
 * moment at which the whole allowance comes back at once.
 */
class SlidingWindowLimiter {
  constructor(clock) {
    this.clock = clock;
    this.windows = new Map();
  }

  get size() {
    return this.windows.size;
  }

  static dropOld(window, now) {
    while (window.times.length > 0 && now - window.times[0] > window.lengthMs) window.times.shift();
  }

  /** Returns { allowed, limit, remaining, resetMs, retryAfterMs }. */
  consume(key, { max, windowSeconds }) {
    const now = this.clock.now();
    let window = this.windows.get(key);
    if (!window) {
      window = { times: [] };
      this.windows.set(key, window);
    }
    window.lengthMs = windowSeconds * 1000;
    SlidingWindowLimiter.dropOld(window, now);

    const allowed = window.times.length <= max;
    window.times.push(now);
    const { times, lengthMs } = window;
    const untilFree = (time) => time + lengthMs - now;
    return {
      allowed,
      limit: max,
      remaining: max - times.length,
      resetMs: untilFree(times[times.length - 1]),
      retryAfterMs: allowed ? 0 : untilFree(times[times.length - 1]),
    };
  }

  /** Forgets keys without any request in their window. */
  sweep() {
    const now = this.clock.now();
    for (const window of this.windows.values()) {
      SlidingWindowLimiter.dropOld(window, now);
    }
  }
}

module.exports = SlidingWindowLimiter;
