'use strict';

const { AppError } = require('../utils/errors');

const toSeconds = (milliseconds) => Math.round(milliseconds);

/** Counts the request, describes the limit in the response headers, and stops requests that go over it. */
module.exports = ({ rateLimits, requestLog }) => (req, res, next) => {
  const { apiClient: client, apiRoute: route } = req;
  const result = rateLimits.check(client, route);
  requestLog.record({ clientId: client.id, routeId: route.id, allowed: result.allowed });

  res.set('X-RateLimit-Limit', String(result.limit));
  res.set('X-RateLimit-Remaining', String(result.remaining));
  res.set('X-RateLimit-Reset', String(toSeconds(result.resetMs)));
  if (result.allowed) return next();

  const retryAfter = Math.max(1, toSeconds(result.retryAfterMs));
  res.set('Retry-After', String(retryAfter));
  return next(new AppError(403, 'FORBIDDEN', 'Too many requests'));
};
