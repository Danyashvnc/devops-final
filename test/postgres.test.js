import assert from 'node:assert/strict';
import { test } from 'node:test';
import pg from 'pg';

test('PostgreSQL 16 accepts an SQL query', {
  skip: !process.env.DATABASE_URL && 'Set DATABASE_URL to run the integration test',
}, async () => {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 5000 });
  await client.connect();
  try {
    const { rows } = await client.query('SHOW server_version');
    assert.match(rows[0].server_version, /^16(?:\.|$)/);
  } finally {
    await client.end();
  }
});
