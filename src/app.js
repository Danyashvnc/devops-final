import { createServer } from 'node:http';
import { collectDefaultMetrics, Counter, Registry } from 'prom-client';

const routes = new Set(['/', '/health', '/metrics']);

export function createApp() {
  const registry = new Registry();
  collectDefaultMetrics({ register: registry });
  const requests = new Counter({
    name: 'http_requests_total',
    help: 'Number of completed HTTP requests.',
    labelNames: ['method', 'route', 'status_code'],
    registers: [registry],
  });

  return createServer(async (req, res) => {
    const path = req.url.split('?', 1)[0];
    const route = routes.has(path) ? path : 'other';
    res.once('finish', () => requests.inc({
      method: ['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'].includes(req.method) ? req.method : 'OTHER',
      route,
      status_code: res.statusCode,
    }));

    if (route === 'other') {
      res.writeHead(404).end();
    } else if (req.method !== 'GET') {
      res.writeHead(405, { Allow: 'GET' }).end();
    } else if (route === '/metrics') {
      try {
        const body = await registry.metrics();
        res.writeHead(200, { 'Content-Type': registry.contentType }).end(body);
      } catch {
        res.writeHead(500).end();
      }
    } else if (route === '/health') {
      res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify({ status: 'ok' }));
    } else {
      res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' }).end('DevOps Final Project');
    }
  });
}
