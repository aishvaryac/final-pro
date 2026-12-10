import request from 'supertest';
import { createBackendApp } from '../backend/app.ts';
import { validateRetrievedPermissions } from '../backend/services/pineconeService.ts';
import type { VectorSearchHit } from '../shared/types.ts';

describe('Module 5: AI Rate Limiting, Unconfigured Fail-Closed Safety & Pinecone Tenant Isolation', () => {
  let app: Awaited<ReturnType<typeof createBackendApp>>['app'];
  let studentCookie = '';

  beforeAll(async () => {
    const built = await createBackendApp();
    app = built.app;

    const reg = await request(app).post('/api/auth/register').send({
      name: 'AI Tester',
      email: 'ai.tester@campus.edu',
      department: 'CSE Department',
      password: 'Password#1234',
    });
    studentCookie = reg.headers['set-cookie'][0];
  });

  test('enforces auth guard and safe unconfigured 503 status without exposing secrets', async () => {
    const unauth = await request(app).post('/api/ai/assist').send({
      prompt: 'Triage my Wi-Fi issue',
      mode: 'triage',
    });
    expect(unauth.status).toBe(401);

    const status = await request(app).get('/api/ai/status').set('Cookie', [studentCookie]);
    expect(status.status).toBe(200);
    expect(status.body.geminiConfigured).toBe(false);
    expect(status.body.pinecone.configured).toBe(false);
    expect(status.body.pinecone.requiredEnvVars).toContain('PINECONE_API_KEY');
  });

  test('enforces AI route rate limiting (429) and fail-closed Pinecone search when env vars are missing', async () => {
    // AI_RATE_LIMIT_MAX=3 in tests/setupEnv.ts
    for (let i = 0; i < 3; i += 1) {
      const r = await request(app)
        .post('/api/ai/semantic-search')
        .set('Cookie', [studentCookie])
        .send({ query: 'projector hdmi broken', topK: 3 });
      expect(r.status).toBe(503);
    }

    const limited = await request(app)
      .post('/api/ai/semantic-search')
      .set('Cookie', [studentCookie])
      .send({ query: 'fourth request should be throttled', topK: 3 });
    expect(limited.status).toBe(429);
  });

  test('Pinecone post-retrieval validation filters out private vectors owned by other users', () => {
    const simulatedMatches: VectorSearchHit[] = [
      {
        id: 'cmp-mine',
        score: 0.92,
        title: 'My Projector Complaint',
        snippet: 'Private student issue',
        category: 'Infrastructure',
        ownerId: 'stu-user-1',
        visibility: 'private',
      },
      {
        id: 'cmp-other-private',
        score: 0.89,
        title: 'Another Student Private Medical Grievance',
        snippet: 'Confidential details',
        category: 'Safety',
        ownerId: 'stu-user-2',
        visibility: 'private',
      },
      {
        id: 'cmp-public-faq',
        score: 0.81,
        title: 'Campus Wi-Fi Troubleshooting Guide',
        snippet: 'Shared campus notice',
        category: 'Wi-Fi & IT',
        ownerId: 'adm-1',
        visibility: 'campus',
      },
    ];

    const studentVisible = validateRetrievedPermissions(simulatedMatches, {
      sub: 'stu-user-1',
      role: 'student',
    });
    expect(studentVisible.map((h) => h.id)).toEqual(['cmp-mine', 'cmp-public-faq']);

    const managerVisible = validateRetrievedPermissions(simulatedMatches, {
      sub: 'mgr-1',
      role: 'manager',
    });
    expect(managerVisible).toHaveLength(3);
  });
});
