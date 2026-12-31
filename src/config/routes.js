'use strict';

/** Published routes. The longest matching path wins. */
module.exports = [
  { id: 'catalogue', path: '/catalogue', limit: { algorithm: 'token-bucket', capacity: 20, refillPerSecond: 5 } },
  { id: 'search', path: '/catalogue/search', limit: { algorithm: 'token-bucket', capacity: 5, refillPerSecond: 0.5 } },
  { id: 'reports', path: '/reports', limit: { algorithm: 'sliding-window', max: 3, windowSeconds: 60 } },
];
