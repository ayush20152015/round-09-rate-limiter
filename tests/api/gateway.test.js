'use strict';

const { setup } = require('../helpers');

describe('API keys', () => {
  test('a request without a key is refused', async () => {
    const { api, upstreams } = setup();
    const response = await api.get('/api/catalogue');
    expect(response.status).toBe(401);
    expect(upstreams.catalogue).not.toHaveBeenCalled();
  });

  test('an unknown key is refused', async () => {
    expect((await setup().call('/catalogue', 'wrong')).status).toBe(401);
  });

  test('a deactivated key is refused', async () => {
    expect((await setup().call('/catalogue', 'old-key')).status).toBe(403);
  });

  test('the health check needs no key', async () => {
    expect((await setup().api.get('/health')).status).toBe(200);
  });
});

describe('forwarding', () => {
  test('passes the request to the service of the route', async () => {
    const { call, upstreams } = setup();
    const response = await call('/reports/2025?format=short');
    expect(response.body).toEqual({ from: 'reports' });
    expect(upstreams.reports).toHaveBeenCalledWith({
      method: 'GET', path: '/reports/2025', query: { format: 'short' }, clientId: 'web',
    });
  });

  test('the most specific route wins', async () => {
    expect((await setup().call('/catalogue/search')).body).toEqual({ from: 'search' });
  });

  test('a path that only starts with the same letters is not a match', async () => {
    const response = await setup().call('/reports-old');
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('ROUTE_NOT_FOUND');
  });

  test('a failing service answers 502', async () => {
    const { call, upstreams } = setup();
    upstreams.reports.mockRejectedValueOnce(new Error('down'));
    expect((await call('/reports')).status).toBe(502);
  });
});

describe('rate limiting', () => {
  test('responses describe the limit', async () => {
    const { call } = setup();
    const { headers } = await call('/reports');
    expect(headers).toMatchObject({ 'x-ratelimit-limit': '2', 'x-ratelimit-remaining': '1', 'x-ratelimit-reset': '60' });
    expect(headers['retry-after']).toBeUndefined();
  });

  test('requests over the limit answer 429 and are not forwarded', async () => {
    const { call, callTimes, upstreams } = setup();
    await callTimes(2, '/reports');
    const response = await call('/reports');
    expect(response.status).toBe(429);
    expect(response.body.error).toMatchObject({ code: 'RATE_LIMITED', details: { retryAfter: 60 } });
    expect(upstreams.reports).toHaveBeenCalledTimes(2);
  });

  test('Retry-After is in whole seconds, rounded up', async () => {
    const { call, callTimes, clock } = setup();
    await callTimes(2, '/reports');
    clock.advance(10500);
    expect((await call('/reports')).headers['retry-after']).toBe('50');
  });
});

describe('usage', () => {
  test('counts allowed and limited requests', async () => {
    const { api, callTimes } = setup();
    await callTimes(3, '/reports');
    const response = await api.get('/admin/usage?clientId=web').set('X-Admin-Key', 'admin');
    expect(response.body.data).toEqual([
      { clientId: 'web', routeId: 'reports', allowed: 2, limited: 1, lastRequestAt: '2025-06-01T10:00:00.000Z' },
    ]);
  });

  test('needs the admin key', async () => {
    expect((await setup().api.get('/admin/usage')).status).toBe(401);
  });
});
