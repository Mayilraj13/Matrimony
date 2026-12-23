import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.SUPABASE_URL = 'https://example.supabase.co';
process.env.SUPABASE_PUBLISHABLE_KEY = 'test-key';
process.env.TRUSTED_CORS_ORIGIN = 'http://localhost:5173';

const { createApp } = await import('../src/app.js');
const { profileSchema } = await import('../src/validations/profile.js');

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

test('profile updates cannot set administrator-managed moderation fields', () => {
  const parsed = profileSchema.safeParse({
    full_name: 'Member Name',
    date_of_birth: '1990-01-01',
    gender: 'female',
    marital_status: 'single',
    verification_status: 'verified',
    is_active: true
  });
  assert.equal(parsed.success, false);
});

test('admin and contact consent routes require authentication', async () => {
  const app = createApp();
  const adminResponse = await request(app).get('/api/admin/stats');
  const contactResponse = await request(app).get('/api/interests/contact-requests');
  assert.equal(adminResponse.status, 401);
  assert.equal(contactResponse.status, 401);
});

test('public contact form rejects invalid submissions', async () => {
  const response = await request(createApp())
    .post('/api/content/contact-messages')
    .send({ name: 'A', email: 'not-an-email', subject: '', message: 'short' });
  assert.equal(response.status, 400);
});

test('protected profile route rejects malformed bearer token', async () => {
  const response = await request(createApp())
    .get('/api/profiles/me')
    .set('Authorization', 'Bearer invalid-test-token');
  assert.equal(response.status, 401);
});
