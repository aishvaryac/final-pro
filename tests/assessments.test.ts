import request from 'supertest';
import { createBackendApp } from '../backend/app.ts';

describe('Module 1: 16 Daily Assessments CRUD, Grading & Progress Tracking', () => {
  let app: Awaited<ReturnType<typeof createBackendApp>>['app'];
  let studentCookie = '';
  let adminCookie = '';

  beforeAll(async () => {
    const built = await createBackendApp();
    app = built.app;

    const stuRes = await request(app).post('/api/auth/register').send({
      name: 'Quiz Student',
      email: 'quiz.student@campus.edu',
      department: 'IT Department',
      password: 'Password#1234',
    });
    studentCookie = stuRes.headers['set-cookie'][0];

    const admRes = await request(app).post('/api/auth/admin-claim').send({
      name: 'Quiz Admin',
      email: 'quiz.admin@campus.edu',
      password: 'AdminPassword#123',
    });
    adminCookie = admRes.headers['set-cookie'][0];
  });

  test('provisions all 16 daily assessments and hides answer keys before submission', async () => {
    const dashRes = await request(app)
      .get('/api/assessments/dashboard')
      .set('Cookie', [studentCookie]);
    expect(dashRes.status).toBe(200);
    expect(dashRes.body.dashboard.totalDays).toBe(16);
    expect(dashRes.body.dashboard.days).toHaveLength(16);
    expect(dashRes.body.dashboard.pendingCount).toBe(16);

    const day1 = await request(app)
      .get('/api/assessments/days/1')
      .set('Cookie', [studentCookie]);
    expect(day1.status).toBe(200);
    expect(day1.body.day.questions.length).toBeGreaterThanOrEqual(3);
    // Ensure answer key and explanation are stripped from GET response
    expect(day1.body.day.questions[0].correctOptionIndex).toBeUndefined();
    expect(day1.body.day.questions[0].explanation).toBeUndefined();
  });

  test('auto-evaluates timed quiz submission, returns explanations, and updates cumulative progress', async () => {
    const day1 = await request(app)
      .get('/api/assessments/days/1')
      .set('Cookie', [studentCookie]);

    const answers = day1.body.day.questions.map((q: { id: string }) => ({
      questionId: q.id,
      selectedIndex: 1,
    }));

    const submitRes = await request(app)
      .post('/api/assessments/days/1/submit')
      .set('Cookie', [studentCookie])
      .send({
        answers,
        timeSpentSeconds: 95,
        timedOut: false,
      });

    expect(submitRes.status).toBe(201);
    expect(submitRes.body.attempt.dayNumber).toBe(1);
    expect(submitRes.body.attempt.evaluations).toHaveLength(day1.body.day.questions.length);
    expect(submitRes.body.attempt.evaluations[0].explanation).toBeTruthy();

    const updatedDash = await request(app)
      .get('/api/assessments/dashboard')
      .set('Cookie', [studentCookie]);
    expect(updatedDash.body.dashboard.completedCount).toBe(1);
    expect(updatedDash.body.dashboard.pendingCount).toBe(15);
    expect(updatedDash.body.dashboard.progressPercentage).toBe(6);
    expect(updatedDash.body.dashboard.history.length).toBe(1);
  });

  test('allows Admin to add and delete questions while blocking Students from managing questions', async () => {
    const newQ = {
      prompt: 'Which HTTP status code indicates forbidden access after authentication?',
      options: ['401', '403', '404', '500'],
      correctOptionIndex: 1,
      explanation: '403 Forbidden denies access when authenticated role lacks permission.',
      category: 'Security & WAPT',
      points: 10,
    };

    const studentAttempt = await request(app)
      .post('/api/assessments/days/2/questions')
      .set('Cookie', [studentCookie])
      .send(newQ);
    expect(studentAttempt.status).toBe(403);

    const adminCreate = await request(app)
      .post('/api/assessments/days/2/questions')
      .set('Cookie', [adminCookie])
      .send(newQ);
    expect(adminCreate.status).toBe(201);
    const addedId = adminCreate.body.day.questions.at(-1).id;

    const adminDelete = await request(app)
      .delete(`/api/assessments/days/2/questions/${addedId}`)
      .set('Cookie', [adminCookie]);
    expect(adminDelete.status).toBe(200);
  });
});
