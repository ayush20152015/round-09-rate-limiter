'use strict';

const { unauthorized } = require('../utils/errors');

/** Identifies the caller by the X-API-Key header and sets req.apiClient. */
module.exports = (clients) => {
  const byKey = new Map(clients.map((client) => [client.apiKey, client]));
  return (req, res, next) => {
    const client = byKey.get(req.get('X-API-Key'));
    if (!client) return next(unauthorized('A valid X-API-Key is required'));
    req.apiClient = client;
    return next();
  };
};
