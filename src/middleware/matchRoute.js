'use strict';

const { AppError } = require('../utils/errors');

const covers = (route, path) => path.startsWith(route.path);

/** Finds the published route for a request and sets req.apiRoute. */
module.exports = (routes) => {
  return (req, res, next) => {
    const route = routes.find((candidate) => covers(candidate, req.path));
    if (!route) return next(new AppError(404, 'ROUTE_NOT_FOUND', `No API is published at ${req.path}`));
    req.apiRoute = route;
    return next();
  };
};
