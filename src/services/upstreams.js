'use strict';

const items = ['bolt', 'nut', 'washer'];

/** In-process stand-ins for the services behind the gateway. */
module.exports = function createUpstreams() {
  return {
    catalogue: async () => ({ status: 200, body: { items } }),
    search: async ({ query }) => ({ status: 200, body: { items: items.filter((item) => item.includes(query.q || '')) } }),
    reports: async ({ path }) => ({ status: 200, body: { report: path, rows: 0 } }),
  };
};
