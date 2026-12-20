import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.SUPABASE_URL = 'https://example.supabase.co';
process.env.SUPABASE_PUBLISHABLE_KEY = 'test-key';
process.env.TRUSTED_CORS_ORIGIN = 'http://localhost:5173';

const { createApp } = await import('../src/app.js');

test('health endpoint is public and returns service status', async () => {
  const response = await request(createApp()).get('/api/health');
  assert.equal(response.status, 200);
  assert.equal(response.body.status, 'ok');
});

test('protected profile route rejects missing bearer token', async () => {
  const response = await request(createApp()).get('/api/profiles/me');
  assert.equal(response.status, 401);
  assert.equal(response.body.error, 'Authentication required');
});

test('protected profile route rejects malformed bearer token', async () => {
  const response = await request(createApp())
    .get('/api/profiles/me')
    .set('Authorization', 'Bearer invalid-test-token');
  assert.equal(response.status, 401);
});
