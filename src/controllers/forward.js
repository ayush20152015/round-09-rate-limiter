'use strict';

const asyncHandler = require('../utils/asyncHandler');
const { AppError } = require('../utils/errors');

/** Passes the request to the service behind its route. */
module.exports = (upstreams) => asyncHandler(async (req, res) => {
  const { apiClient: client, apiRoute: route } = req;
  let response;
  try {
    response = await upstreams[route.id]({ method: req.method, path: req.path, query: req.query, clientId: client.id });
  } catch {
    throw new AppError(502, 'UPSTREAM_UNAVAILABLE', 'The service behind this API did not answer');
  }
  res.status(response.status).json(response.body);
});
