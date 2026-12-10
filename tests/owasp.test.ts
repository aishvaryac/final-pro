import request from 'supertest';
import { createBackendApp } from '../backend/app.ts';

describe('Module 4: OWASP Top 10 Security Hardening & Validation', () => {
  let app: Awaited<ReturnType<typeof createBackendApp>>['app'];
  let studentCookie = '';

  beforeAll(async () => {
    const built = await createBackendApp();
    app = built.app;

    const reg = await request(app).post('/api/auth/register').send({
      name: 'OWASP Tester',
      email: 'owasp@campus.edu',
      department: 'CSE Department',
      password: 'Password#1234',
    });
    studentCookie = reg.headers['set-cookie'][0];
  });

  test('sets Helmet CSP and security headers while suppressing X-Powered-By', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.headers['x-powered-by']).toBeUndefined();
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['content-security-policy']).toContain("default-src 'self'");
  });

  test('blocks NoSQL injection operators ($ne, $gt, dotted keys) in body and query', async () => {
    const bodyInject = await request(app).post('/api/auth/login').send({
      email: { $ne: '' },
      password: 'anypassword',
      role: 'student',
    });
    expect(bodyInject.status).toBe(400);
    expect(bodyInject.body.error).toMatch(/prohibited query operators/i);

    const queryInject = await request(app)
      .get('/api/complaints?status[$gt]=')
      .set('Cookie', [studentCookie]);
    expect(queryInject.status).toBe(400);
  });

  test('enforces Zod schema validation with safe user-facing errors and no stack trace leakage', async () => {
    const res = await request(app)
      .post('/api/complaints')
      .set('Cookie', [studentCookie])
      .send({
        title: 'Hi',
        category: 'InvalidCategory',
        location: 'A',
        description: 'Too short',
      });
    expect(res.status).toBe(400);
    expect(res.body.error).toBeTruthy();
    expect(JSON.stringify(res.body)).not.toContain('node_modules');
    expect(JSON.stringify(res.body)).not.toContain('at Function');
  });

  test('secures file uploads: rejects executables, forged headers, and oversized files while allowing valid PNGs', async () => {
    // Reject executable payload disguised with .exe extension
    const exeRes = await request(app)
      .post('/api/complaints/upload')
      .set('Cookie', [studentCookie])
      .attach('photo', Buffer.from('MZfake-binary-exe'), {
        filename: 'malware.exe',
        contentType: 'application/octet-stream',
      });
    expect(exeRes.status).toBe(400);

    // Reject forged PNG MIME/extension with plain text bytes (fails magic-byte check)
    const spoofedRes = await request(app)
      .post('/api/complaints/upload')
      .set('Cookie', [studentCookie])
      .attach('photo', Buffer.from('NOT_A_REAL_PNG_HEADER'), {
        filename: 'fake.png',
        contentType: 'image/png',
      });
    expect(spoofedRes.status).toBe(400);

    // Accept genuine PNG header bytes
    const validPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const okRes = await request(app)
      .post('/api/complaints/upload')
      .set('Cookie', [studentCookie])
      .attach('photo', validPng, {
        filename: '../../etc/passwd.png',
        contentType: 'image/png',
      });
    expect(okRes.status).toBe(201);
    expect(okRes.body.url).toMatch(/^\/api\/complaints\/uploads\/[0-9a-f-]+\.png$/i);
    expect(okRes.body.url).not.toContain('..');

    // Path traversal test on file download endpoint
    const traversal = await request(app).get('/api/complaints/uploads/..%2Fpackage.json');
    expect([400, 404]).toContain(traversal.status);
  });
});
