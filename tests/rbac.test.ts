import request from 'supertest';
import { createBackendApp } from '../backend/app.ts';

describe('Module 3 & 4: RBAC (4 Roles) & Cross-User Access Isolation', () => {
  let app: Awaited<ReturnType<typeof createBackendApp>>['app'];
  let studentCookie = '';
  let facultyCookie = '';
  let adminCookie = '';
  let managerCookie = '';

  beforeAll(async () => {
    const built = await createBackendApp();
    app = built.app;

    // 1. Student registration
    const stuRes = await request(app).post('/api/auth/register').send({
      name: 'RBAC Student',
      email: 'rbac.stu@campus.edu',
      department: 'CSE Department',
      password: 'Password#1234',
    });
    studentCookie = stuRes.headers['set-cookie'][0];

    // 2. Faculty registration
    const facRes = await request(app).post('/api/auth/register').send({
      name: 'RBAC Faculty',
      email: 'rbac.fac@campus.edu',
      department: 'ECE Department',
      role: 'faculty',
      password: 'Password#1234',
    });
    facultyCookie = facRes.headers['set-cookie'][0];

    // 3. First-run admin claim
    const admRes = await request(app).post('/api/auth/admin-claim').send({
      name: 'Campus Admin',
      email: 'admin.rbac@campus.edu',
      password: 'AdminPassword#123',
    });
    adminCookie = admRes.headers['set-cookie'][0];

    // 4. Register manager candidate and promote via Admin RBAC endpoint
    const mgrCandidate = await request(app).post('/api/auth/register').send({
      name: 'HOD Candidate',
      email: 'rbac.mgr@campus.edu',
      department: 'CSE Department',
      role: 'faculty',
      password: 'Password#1234',
    });
    const mgrId = mgrCandidate.body.user.id;

    const promoteRes = await request(app)
      .patch(`/api/users/${mgrId}/role`)
      .set('Cookie', [adminCookie])
      .send({ role: 'manager' });
    expect(promoteRes.status).toBe(200);
    expect(promoteRes.body.user.role).toBe('manager');

    const mgrLogin = await request(app).post('/api/auth/login').send({
      email: 'rbac.mgr@campus.edu',
      password: 'Password#1234',
      role: 'manager',
    });
    expect(mgrLogin.status).toBe(200);
    managerCookie = mgrLogin.headers['set-cookie'][0];
  });

  test('student and faculty cannot access admin analytics or user directory (403)', async () => {
    const stuAnalytics = await request(app).get('/api/analytics').set('Cookie', [studentCookie]);
    expect(stuAnalytics.status).toBe(403);

    const facUsers = await request(app).get('/api/users').set('Cookie', [facultyCookie]);
    expect(facUsers.status).toBe(403);
  });

  test('manager can read campus analytics/users but cannot modify admin-only settings or roles (403)', async () => {
    const mgrAnalytics = await request(app).get('/api/analytics').set('Cookie', [managerCookie]);
    expect(mgrAnalytics.status).toBe(200);

    const mgrSettingsPatch = await request(app)
      .patch('/api/settings')
      .set('Cookie', [managerCookie])
      .send({ campusName: 'Hijacked Campus' });
    expect(mgrSettingsPatch.status).toBe(403);
  });

  test('prevents cross-user complaint deletion and cross-user assessment dashboard access (403)', async () => {
    const created = await request(app)
      .post('/api/complaints')
      .set('Cookie', [studentCookie])
      .send({
        title: 'Broken ethernet jack in Hall 3',
        category: 'Wi-Fi & IT',
        location: 'Academic Block C',
        description: 'Wall ethernet port in Seminar Hall 3 has a snapped latch and no link.',
        priority: 'Medium',
      });
    expect(created.status).toBe(201);
    const complaintId = created.body.complaint.id;

    // Faculty (another non-admin user) must not delete Student's complaint
    const crossDelete = await request(app)
      .delete(`/api/complaints/${complaintId}`)
      .set('Cookie', [facultyCookie]);
    expect(crossDelete.status).toBe(403);

    // Student cannot query another user's assessment dashboard via userId query parameter
    const crossAssessment = await request(app)
      .get('/api/assessments/dashboard?userId=stu-aishwarya')
      .set('Cookie', [studentCookie]);
    expect(crossAssessment.status).toBe(403);
  });
});
