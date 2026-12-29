import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

// Run against an isolated schema so real data is never touched.
process.env.DB_SCHEMA = `powerx_test_${Date.now()}`;
process.env.JWT_SECRET ||= 'test-secret';

const { default: prisma, DB_SCHEMA } = await import('../utils/prisma.js');
const { ensureDatabaseSchema } = await import('../utils/database.js');
const { default: app } = await import('../app.js');

const testUser = { name: 'Test User', email: 'test@example.com', password: 'securepassword123' };
let server;
let baseUrl;
let authToken;

const call = async (path, { method = 'GET', body, token } = {}) => {
  const response = await fetch(`${baseUrl}${path}`, {
    method,
    headers: {
      'content-type': 'application/json',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: response.status, body: await response.json() };
};

before(async () => {
  await ensureDatabaseSchema();
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}/api/v1`;
});

after(async () => {
  server?.close();
  await prisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${DB_SCHEMA}" CASCADE`);
  await prisma.$disconnect();
});

test('registers a new user as a sales executive', async () => {
  const res = await call('/auth/register', { method: 'POST', body: testUser });
  assert.equal(res.status, 201);
  assert.equal(res.body.user.email, testUser.email);
  assert.equal(res.body.user.role, 'SALES_EXECUTIVE');
});

test('rejects a duplicate registration', async () => {
  const res = await call('/auth/register', { method: 'POST', body: testUser });
  assert.equal(res.status, 400);
  assert.match(res.body.message, /already exists/i);
});

test('logs in with correct credentials', async () => {
  const res = await call('/auth/login', { method: 'POST', body: testUser });
  assert.equal(res.status, 200);
  assert.equal(typeof res.body.token, 'string');
  authToken = res.body.token;
});

test('rejects an incorrect password', async () => {
  const res = await call('/auth/login', { method: 'POST', body: { ...testUser, password: 'wrongpassword' } });
  assert.equal(res.status, 401);
});

test('rejects an unknown user', async () => {
  const res = await call('/auth/login', { method: 'POST', body: { ...testUser, email: 'nobody@example.com' } });
  assert.equal(res.status, 401);
});

test('requires a token to list leads', async () => {
  assert.equal((await call('/leads')).status, 401);
});

test('creates and lists a lead', async () => {
  const created = await call('/leads', {
    method: 'POST',
    token: authToken,
    body: { firstName: 'Jane', lastName: 'Doe', email: 'jane@example.com' },
  });
  assert.equal(created.status, 201);

  const list = await call('/leads', { token: authToken });
  assert.equal(list.status, 200);
  assert.equal(list.body.data.length, 1);
});

test('lists activities across accessible leads', async () => {
  const { body } = await call('/leads', { token: authToken });
  const leadId = body.data[0].id;
  const updated = await call(`/leads/${leadId}`, { method: 'PATCH', token: authToken, body: { status: 'CONTACTED' } });
  assert.equal(updated.body.activity.type, 'STATUS_CHANGE');

  const all = await call('/activities', { token: authToken });
  assert.equal(all.status, 200);
  assert.equal(all.body.data.activities.length, 1);

  const single = await call(`/leads/${leadId}/activities`, { token: authToken });
  assert.equal(single.body.data.activities.length, 1);
});

test('resets a password with a valid token', async () => {
  const { createHash } = await import('node:crypto');
  await prisma.user.update({
    where: { email: testUser.email },
    data: {
      resetPasswordToken: createHash('sha256').update('reset-token').digest('hex'),
      resetPasswordExpires: new Date(Date.now() + 60000),
    },
  });
  const reset = await call('/auth/reset-password/reset-token', { method: 'PATCH', body: { password: 'newpassword1' } });
  assert.equal(reset.status, 200);
  const login = await call('/auth/login', { method: 'POST', body: { email: testUser.email, password: 'newpassword1' } });
  assert.equal(login.status, 200);
});

test('restricts owner analytics to managers and admins', async () => {
  assert.equal((await call('/dashboard/owner', { token: authToken })).status, 403);
});
