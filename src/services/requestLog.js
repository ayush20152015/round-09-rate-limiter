'use strict';

/** Totals per client and route, and the most recent requests. */
class RequestLog {
  constructor({ clock, size }) {
    this.clock = clock;
    this.size = size;
    this.recent = [];
    this.totals = new Map();
  }

  record({ clientId, routeId, allowed }) {
    const at = new Date(this.clock.now()).toISOString();
    this.recent.push({ at, clientId, routeId, allowed });

    const key = `${clientId}:${routeId}`;
    const total = this.totals.get(key) || { clientId, routeId, allowed: 0, limited: 0 };
    total[allowed ? 'allowed' : 'limited'] += 1;
    total.lastRequestAt = at;
    this.totals.set(key, total);
  }

  usage(clientId) {
    return [...this.totals.values()].filter((total) => clientId === undefined || total.clientId === clientId);
  }

  /** Newest first. */
  latest() {
    return [...this.recent].reverse();
  }
}

module.exports = RequestLog;
