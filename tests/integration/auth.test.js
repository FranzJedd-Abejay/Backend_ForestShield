/**
 * @file tests/integration/auth.test.js
 * @framework Jest + Supertest
 * @layer Test
 * @description Exercises authentication endpoints, credential handling, and token behavior through the test harness.
 * @signature Jest describe()/test() / Supertest request(app)
 * @relationships
 *   - `jsonwebtoken`: Signs and verifies jwt access tokens.
 *   - `../helpers`: Provides shared test helpers and fixtures.
 *   - `../../src/config/env`: Provides validated runtime environment configuration.
 */

'use strict';


// 2. Third-Party Packages (Express / Knex / Security)
const jwt = require('jsonwebtoken'); // Signs and verifies jwt access tokens.

// 3. Internal Project Modules (Layer Relationships)
const {
  request,
  app,
  fixtures,
} = require('../helpers'); // Provides shared test helpers and fixtures.
const env = require('../../src/config/env'); // Provides validated runtime environment configuration.

describe('Authentication API', () => {
  test('registers a REPORTER without exposing the password hash', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        full_name: 'New Reporter',
        email: 'new.reporter@example.test',
        password: 'StrongPass123',
      });

    expect(response.status).toBe(201);
    expect(response.body.data.user.role).toBe('REPORTER');
    expect(response.body.data.user).not.toHaveProperty('password_hash');
    expect(response.body.data.accessToken).toEqual(expect.any(String));
    expect(response.body.data.refreshToken).toEqual(expect.any(String));
  });

  test('rejects duplicate email with EMAIL_TAKEN', async () => {
    const body = {
      full_name: 'Duplicate Reporter',
      email: 'duplicate@example.test',
      password: 'StrongPass123',
    };
    const first = await request(app).post('/api/auth/register').send(body);
    const second = await request(app).post('/api/auth/register').send({
      ...body,
      email: 'DUPLICATE@example.test',
    });

    expect(first.status).toBe(201);
    expect(second.status).toBe(409);
    expect(second.body.error.code).toBe('EMAIL_TAKEN');
  });

  test('returns field-level validation details for a bad email and weak password', async () => {
    const badEmail = await request(app)
      .post('/api/auth/register')
      .send({ full_name: 'Invalid', email: 'not-an-email', password: 'StrongPass123' });
    const weakPassword = await request(app)
      .post('/api/auth/register')
      .send({ full_name: 'Invalid', email: 'valid@example.test', password: 'weak' });

    expect(badEmail.status).toBe(400);
    expect(badEmail.body.error.code).toBe('VALIDATION_ERROR');
    expect(badEmail.body.error.details).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: 'email' }),
    ]));
    expect(weakPassword.status).toBe(400);
    expect(weakPassword.body.error.code).toBe('VALIDATION_ERROR');
    expect(weakPassword.body.error.details).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: 'password' }),
    ]));
  });

  test('logs in and returns access and refresh tokens', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({
        email: fixtures().users.reporter.email,
        password: fixtures().password,
      });

    expect(response.status).toBe(200);
    expect(response.body.data.accessToken).toEqual(expect.any(String));
    expect(response.body.data.refreshToken).toEqual(expect.any(String));
    expect(response.body.data.user).not.toHaveProperty('password_hash');
  });

  test('rejects an incorrect password', async () => {
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: fixtures().users.reporter.email, password: 'WrongPassword1' });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  test('rejects missing and expired access tokens on /auth/me', async () => {
    const missing = await request(app).get('/api/auth/me');
    const user = fixtures().users.reporter;
    const expiredToken = jwt.sign(
      { sub: user.id, role: user.role, exp: Math.floor(Date.now() / 1000) - 30 },
      env.JWT_ACCESS_SECRET,
      { algorithm: 'HS256' },
    );
    const expired = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${expiredToken}`);

    expect(missing.status).toBe(401);
    expect(expired.status).toBe(401);
  });

  test('returns the current user, rotates refresh tokens, and revokes logout tokens', async () => {
    const login = await request(app)
      .post('/api/auth/login')
      .send({
        email: fixtures().users.reporter.email,
        password: fixtures().password,
      });
    const currentUser = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.data.accessToken}`);
    const refreshed = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: login.body.data.refreshToken });
    const reused = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: login.body.data.refreshToken });
    const logout = await request(app)
      .post('/api/auth/logout')
      .send({ refreshToken: refreshed.body.data.refreshToken });
    const revoked = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: refreshed.body.data.refreshToken });

    expect(currentUser.status).toBe(200);
    expect(currentUser.body.data.user.id).toBe(fixtures().users.reporter.id);
    expect(refreshed.status).toBe(200);
    expect(refreshed.body.data.refreshToken).not.toBe(login.body.data.refreshToken);
    expect(reused.status).toBe(401);
    expect(logout.status).toBe(200);
    expect(revoked.status).toBe(401);
  });

  test('applies the login and registration rate limit', async () => {
    const responses = [];
    for (let index = 0; index < 11; index += 1) {
      responses.push(await request(app)
        .post('/api/auth/login')
        .send({ email: `rate-${index}@example.test`, password: 'InvalidPass1' }));
    }

    expect(responses.some((response) => response.status === 429)).toBe(true);
    expect(responses.find((response) => response.status === 429).body.error.code)
      .toBe('RATE_LIMIT_EXCEEDED');
  });

  test('formats malformed JSON and oversized JSON request errors', async () => {
    const malformed = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');
    const oversized = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send(JSON.stringify({ payload: 'x'.repeat(1_100_000) }));

    expect(malformed.status).toBe(400);
    expect(malformed.body.error.code).toBe('INVALID_JSON');
    expect(oversized.status).toBe(413);
    expect(oversized.body.error.code).toBe('PAYLOAD_TOO_LARGE');
  });
});
