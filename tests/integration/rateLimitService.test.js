'use strict';

const { setup } = require('../helpers');

describe('limits per client and route', () => {
  test('one client cannot use up the limit of another', async () => {
    const { call, callTimes } = setup();
    await callTimes(3, '/reports', 'web-key');
    expect((await call('/reports', 'partner-key')).status).toBe(200);
  });

  test('each route has its own limit', async () => {
    const { call, callTimes } = setup();
    await callTimes(3, '/reports');
    expect((await call('/catalogue')).status).toBe(200);
  });

  test('a client can have a higher limit', async () => {
    const { callTimes } = setup();
    expect(await callTimes(5, '/reports', 'partner-key')).toEqual([200, 200, 200, 200, 429]);
  });
});

describe('memory', () => {
  test('forgets clients that have been quiet for long enough', async () => {
    const { app, call, clock } = setup();
    await call('/reports');
    await call('/catalogue');
    expect(app.locals.rateLimits.size).toBe(2);
    clock.advance(61000);
    app.locals.rateLimits.sweep();
    expect(app.locals.rateLimits.size).toBe(0);
  });

  test('sweeping does not reset a limit that is still in use', async () => {
    const { app, call, clock } = setup();
    await call('/catalogue/search');
    clock.advance(2000);
    app.locals.rateLimits.sweep();
    expect((await call('/catalogue/search')).status).toBe(429);
  });

  test('keeps a limited number of recent requests', async () => {
    const { api, callTimes } = setup({ config: { adminKey: 'admin', requestLogSize: 3 } });
    await callTimes(5, '/catalogue');
    const response = await api.get('/admin/requests').set('X-Admin-Key', 'admin');
    expect(response.body.data).toHaveLength(3);
  });
});
