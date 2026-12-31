'use strict';

const request = require('supertest');
const { createApp } = require('../src/app');

const ROUTES = [
  { id: 'catalogue', path: '/catalogue', limit: { algorithm: 'token-bucket', capacity: 3, refillPerSecond: 1 } },
  { id: 'search', path: '/catalogue/search', limit: { algorithm: 'token-bucket', capacity: 1, refillPerSecond: 0.1 } },
  { id: 'reports', path: '/reports', limit: { algorithm: 'sliding-window', max: 2, windowSeconds: 60 } },
];

const CLIENTS = [
  { id: 'web', apiKey: 'web-key', active: true },
  { id: 'partner', apiKey: 'partner-key', active: true, limits: { reports: { max: 4 } } },
  { id: 'old-app', apiKey: 'old-key', active: false },
];

/** A clock that only moves when a test moves it. */
function createClock() {
  return {
    time: Date.parse('2025-06-01T10:00:00.000Z'),
    now() { return this.time; },
    advance(milliseconds) { this.time += milliseconds; },
  };
}

function setup(options = {}) {
  const clock = createClock();
  const upstream = (name) => jest.fn(async () => ({ status: 200, body: { from: name } }));
  const upstreams = { catalogue: upstream('catalogue'), search: upstream('search'), reports: upstream('reports') };
  const app = createApp({ clock, routes: ROUTES, clients: CLIENTS, upstreams, config: { adminKey: 'admin' }, ...options });
  const api = request(app);
  const call = (path, key = 'web-key') => api.get(`/api${path}`).set('X-API-Key', key);
  /** Makes several requests one after another and returns their status codes. */
  const callTimes = async (count, path, key) => {
    const statuses = [];
    for (let index = 0; index < count; index += 1) statuses.push((await call(path, key)).status);
    return statuses;
  };
  return { api, app, call, callTimes, clock, upstreams };
}

module.exports = { setup, createClock };
