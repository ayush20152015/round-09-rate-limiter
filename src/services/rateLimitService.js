'use strict';

const SlidingWindowLimiter = require('../limiters/slidingWindowLimiter');
const TokenBucketLimiter = require('../limiters/tokenBucketLimiter');

class RateLimitService {
  constructor(clock) {
    this.limiters = {
      'token-bucket': new TokenBucketLimiter(clock),
      'sliding-window': new SlidingWindowLimiter(clock),
    };
  }

  /** The route's limit with the values that were agreed with this client. */
  static ruleFor(client, route) {
    return { ...client.limits?.[route.id], ...route.limit };
  }

  /** Counts a request of a client on a route. */
  check(client, route) {
    const rule = RateLimitService.ruleFor(client, route);
    return this.limiters[rule.algorithm].consume(route.id, rule);
  }

  sweep() {
    Object.values(this.limiters).forEach((limiter) => limiter.sweep());
  }

  /** How many client and route combinations are kept in memory. */
  get size() {
    return Object.values(this.limiters).reduce((sum, limiter) => sum + limiter.size, 0);
  }
}

module.exports = RateLimitService;
