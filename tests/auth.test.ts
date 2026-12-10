import request from 'supertest';
import { createBackendApp } from '../backend/app.ts';
import {
  BCRYPT_SALT_ROUNDS,
  hashPassword,
  signAuthToken,
  verifyPassword,
} from '../backend/middleware/auth.ts';

describe('Module 3: Authentication, Bcrypt & HttpOnly JWT Cookie Security', () => {
  let app: Awaited<ReturnType<typeof createBackendApp>>['app'];

  beforeAll(async () => {
    const built = await createBackendApp();
    app = built.app;
  });

  test('hashes passwords with bcryptjs >= 10 salt rounds and never stores plaintext', () => {
    expect(BCRYPT_SALT_ROUNDS).toBeGreaterThanOrEqual(10);
    const hash = hashPassword('CampusPass#2026');
    expect(hash).toMatch(/^\$2[aby]\$12\$/);
    expect(hash).not.toContain('CampusPass#2026');
    expect(verifyPassword('CampusPass#2026', hash)).toBe(true);
    expect(verifyPassword('WrongPass', hash)).toBe(false);
  });

  test('registers a student and issues an HttpOnly cookie with zero token leaked in body', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'WAPT Student',
      email: 'wapt.student@campus.edu',
      department: 'CSE Department',
      rollNumber: '22CS999',
      password: 'StrongPassword#123',
    });

    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe('wapt.student@campus.edu');
    expect(res.body.user.role).toBe('student');
    expect(res.body.token).toBeUndefined();

    const setCookie = res.headers['set-cookie']?.[0] || '';
    expect(setCookie).toContain('sparkdesk_token=');
    expect(setCookie).toContain('HttpOnly');
    expect(setCookie).toContain('SameSite=');
  });

  test('blocks privilege escalation during registration', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Attacker',
      email: 'attacker@campus.edu',
      department: 'CSE Department',
      password: 'Password#1234',
      role: 'admin',
    });
    expect([400, 403]).toContain(res.status);
  });

  test('rejects invalid and expired JWT tokens cleanly with 401', async () => {
    const invalidRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', ['sparkdesk_token=tampered.jwt.token']);
    expect(invalidRes.status).toBe(401);

    const expiredJwt = signAuthToken(
      {
        sub: 'stu-expired',
        email: 'expired@campus.edu',
        name: 'Expired',
        role: 'student',
        department: 'CSE Department',
      },
      -10
    );
    const expiredRes = await request(app)
      .get('/api/auth/me')
      .set('Cookie', [`sparkdesk_token=${expiredJwt}`]);
    expect(expiredRes.status).toBe(401);
  });

  test('clears HttpOnly session cookie on logout', async () => {
    const res = await request(app).post('/api/auth/logout');
    expect(res.status).toBe(200);
    expect(res.body.loggedOut).toBe(true);
    const setCookie = res.headers['set-cookie']?.[0] || '';
    expect(setCookie).toContain('sparkdesk_token=');
    expect(setCookie).toContain('Max-Age=0');
  });
});
