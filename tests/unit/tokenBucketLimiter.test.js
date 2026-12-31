'use strict';

const TokenBucketLimiter = require('../../src/limiters/tokenBucketLimiter');
const { createClock } = require('../helpers');

describe('TokenBucketLimiter', () => {
  const rule = { capacity: 3, refillPerSecond: 2 };
  let clock;
  let limiter;
  const take = (count, key = 'a') => Array.from({ length: count }, () => limiter.consume(key, rule).allowed);

  beforeEach(() => {
    clock = createClock();
    limiter = new TokenBucketLimiter(clock);
  });

  test('a new bucket is full', () => {
    expect(limiter.consume('a', rule)).toMatchObject({ allowed: true, limit: 3, remaining: 2 });
  });

  test('requests are refused when the bucket is empty', () => {
    expect(take(4)).toEqual([true, true, true, false]);
  });

  test('tokens come back at the configured rate', () => {
    take(3);
    clock.advance(500);
    expect(take(2)).toEqual([true, false]);
  });

  test('a bucket never holds more than its capacity', () => {
    take(1);
    clock.advance(60000);
    expect(take(4)).toEqual([true, true, true, false]);
  });

  test('parts of a token are not lost', () => {
    take(3);
    clock.advance(300);
    expect(take(1)).toEqual([false]);
    clock.advance(200);
    expect(take(1)).toEqual([true]);
  });
});
