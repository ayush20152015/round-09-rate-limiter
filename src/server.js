'use strict';

const config = require('./config');
const { createApp } = require('./app');

const app = createApp();

setInterval(() => app.locals.rateLimits.sweep(), config.sweepIntervalMs);
app.listen(config.port, () => {
  console.log(`API gateway listening on http://localhost:${config.port}`);
});
