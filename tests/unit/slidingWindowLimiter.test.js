'use strict';

const SlidingWindowLimiter = require('../../src/limiters/slidingWindowLimiter');
const { createClock } = require('../helpers');

describe('SlidingWindowLimiter', () => {
  const rule = { max: 2, windowSeconds: 10 };
  let clock;
  let limiter;
  const allowed = () => limiter.consume('a', rule).allowed;

  beforeEach(() => {
    clock = createClock();
    limiter = new SlidingWindowLimiter(clock);
  });

  test('allows the maximum and then refuses', () => {
    expect([allowed(), allowed(), allowed()]).toEqual([true, true, false]);
  });

  test('a request leaves the window after exactly its length', () => {
    allowed();
    clock.advance(4000);
    allowed();
    clock.advance(5999);
    expect(allowed()).toBe(false);
    clock.advance(1);
    expect(allowed()).toBe(true);
  });

  test('refused requests do not count', () => {
    allowed();
    allowed();
    clock.advance(9000);
    allowed();
    clock.advance(1000);
    expect(allowed()).toBe(true);
  });
});
