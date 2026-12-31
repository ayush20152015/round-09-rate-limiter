'use strict';

const express = require('express');
const defaults = require('./config');
const defaultClients = require('./config/clients');
const defaultRoutes = require('./config/routes');
const RateLimitService = require('./services/rateLimitService');
const RequestLog = require('./services/requestLog');
const createUpstreams = require('./services/upstreams');
const createRequireClient = require('./middleware/requireClient');
const createMatchRoute = require('./middleware/matchRoute');
const createRateLimit = require('./middleware/rateLimit');
const createForward = require('./controllers/forward');
const createAdminRoutes = require('./routes/adminRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

/**
 * clock: { now() } in milliseconds.
 * upstreams: { [routeId]: async ({ method, path, query, clientId }) => ({ status, body }) }
 * app.locals.rateLimits gives access to the limiter state: sweep() and size.
 */
function createApp({
  clock = Date, clients = defaultClients, routes = defaultRoutes, upstreams = createUpstreams(), config: overrides = {},
} = {}) {
  const config = { ...defaults, ...overrides };
  const rateLimits = new RateLimitService(clock);
  const requestLog = new RequestLog({ clock, size: config.requestLogSize });

  const app = express();
  app.locals.rateLimits = rateLimits;
  app.use(express.json());
  app.get('/health', (req, res) => res.json({ status: 'ok' }));
  app.use('/admin', createAdminRoutes({ requestLog, adminKey: config.adminKey }));
  app.use(
    '/api',
    createRequireClient(clients),
    createMatchRoute(routes),
    createRateLimit({ rateLimits, requestLog }),
    createForward(upstreams),
  );
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

module.exports = { createApp };
