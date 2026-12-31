'use strict';

const { Router } = require('express');
const { unauthorized } = require('../utils/errors');

module.exports = ({ requestLog, adminKey }) => {
  const router = Router();

  router.use((req, res, next) => {
    if (req.get('X-Admin-Key') !== adminKey) return next(unauthorized('A valid X-Admin-Key is required'));
    return next();
  });

  router.get('/usage', (req, res) => {
    res.json({ data: requestLog.usage(req.query.clientId) });
  });

  router.get('/requests', (req, res) => {
    res.json({ data: requestLog.latest() });
  });

  return router;
};
