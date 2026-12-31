'use strict';

/** `limits` replaces values of a route's limit for one client. */
module.exports = [
  { id: 'web', apiKey: 'web-key', active: true },
  { id: 'partner', apiKey: 'partner-key', active: true, limits: { reports: { max: 10 } } },
  { id: 'old-app', apiKey: 'old-key', active: false },
];
