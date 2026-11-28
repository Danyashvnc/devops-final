import assert from 'node:assert/strict';
import { once } from 'node:events';
import { before, after, test } from 'node:test';
import { createApp } from '../src/app.js';

let server, base;
before(async () => {
  server = createApp();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => new Promise((resolve) => server.close(resolve)));

test('GET / returns the project title', async () => {
  const res = await fetch(base);
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /text\/plain/);
  assert.equal(await res.text(), 'DevOps Final Project');
});

test('GET /health returns the JSON status', async () => {
  const res = await fetch(base + '/health?probe=1');
  assert.equal(res.status, 200);
  assert.match(res.headers.get('content-type'), /application\/json/);
  assert.deepEqual(await res.json(), { status: 'ok' });
});

test('unknown paths and unsupported methods return 404 and 405', async () => {
  assert.equal((await fetch(base + '/unknown-id-42')).status, 404);
  const res = await fetch(base + '/health', { method: 'POST' });
  assert.equal(res.status, 405);
  assert.equal(res.headers.get('allow'), 'GET');
});

test('Prometheus exports runtime metrics and counts completed requests', async () => {
  const read = async () => {
    const res = await fetch(base + '/metrics');
    assert.equal(res.status, 200);
    assert.match(res.headers.get('content-type'), /text\/plain; version=0\.0\.4/);
    const body = await res.text();
    assert.match(body, /^nodejs_version_info\{/m);
    assert.match(body, /^# TYPE http_requests_total counter$/m);
    assert.doesNotMatch(body, /unknown-id-42|probe=1/);
    const labels = ['method="GET"', 'route="/"', 'status_code="200"'];
    const sample = body.split('\n').find(line =>
      line.startsWith('http_requests_total{') && labels.every(label => line.includes(label))
    );
    return sample ? Number(sample.split(' ').at(-1)) : 0;
  };
  const count = await read();
  await (await fetch(base + '/')).text();
  await (await fetch(base + '/?from=test')).text();
  assert.equal(await read(), count + 2);
});
