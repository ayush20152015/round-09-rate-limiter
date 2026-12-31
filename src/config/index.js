'use strict';

require('dotenv').config({ quiet: true });

module.exports = {
  port: Number(process.env.PORT) || 3009,
  adminKey: process.env.ADMIN_KEY || 'local-admin-key',
  requestLogSize: 1000,
  sweepIntervalMs: 60 * 1000,
};
