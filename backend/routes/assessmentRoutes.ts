import { Router } from 'express';
import type { PublicAssessmentQuestion } from '../../shared/types.ts';
import {
  requireAdmin,
  requireAuth,
  requireStaff,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { AppError } from '../middleware/security.ts';
import { emitAssessmentSubmitted } from '../services/realtime.ts';
import {
  addQuestionToDay,
  deleteQuestionFromDay,
  getAssessmentDashboardForUser,
  getAssessmentDay,
  listAllAssessmentAttempts,
  listAssessmentDays,
  submitAssessmentAttempt,
  updateQuestionInDay,
} from '../store/repository.ts';
import {
  assessmentDayParamSchema,
  assessmentQuestionBodySchema,
  submitAssessmentSchema,
} from '../validation/schemas.ts';

export const assessmentRouter = Router();

// User-specific dashboard summary (prevents accessing other users' private attempts)
assessmentRouter.get('/dashboard', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const requestedUserId =
      typeof req.query.userId === 'string' ? req.query.userId : req.authUser!.sub;
    if (
      requestedUserId !== req.authUser!.sub &&
      req.authUser!.role !== 'admin'
    ) {
      throw new AppError(403, 'You cannot access another user’s assessment progress.');
    }
    const dashboard = await getAssessmentDashboardForUser(requestedUserId);
    res.json({ dashboard });
  } catch (err) {
    next(err);
  }
});

// Admin/Manager view of aggregate assessment attempts across campus
assessmentRouter.get('/admin/overview', requireStaff, async (_req, res, next) => {
  try {
    const [days, attempts] = await Promise.all([
      listAssessmentDays(),
      listAllAssessmentAttempts(),
    ]);
    res.json({ days, attempts });
  } catch (err) {
    next(err);
  }
});

// Get questions for a specific day (sanitized: strips correctOptionIndex & explanation)
assessmentRouter.get('/days/:dayNumber', requireAuth, async (req, res, next) => {
  try {
    const { dayNumber } = assessmentDayParamSchema.parse(req.params);
    const day = await getAssessmentDay(dayNumber);
    if (!day) {
      throw new AppError(404, `Assessment Day ${dayNumber} not found.`);
    }

    const publicQuestions: PublicAssessmentQuestion[] = day.questions.map((q) => ({
      id: q.id,
      prompt: q.prompt,
      codeSnippet: q.codeSnippet,
      options: q.options,
      category: q.category,
      points: q.points,
    }));

    res.json({
      day: {
        dayNumber: day.dayNumber,
        title: day.title,
        topic: day.topic,
        difficulty: day.difficulty,
        durationSeconds: day.durationSeconds,
        questions: publicQuestions,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Submit answers for automatic server-side evaluation
assessmentRouter.post(
  '/days/:dayNumber/submit',
  requireAuth,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const { dayNumber } = assessmentDayParamSchema.parse(req.params);
      const body = submitAssessmentSchema.parse(req.body);

      const attempt = await submitAssessmentAttempt({
        userId: req.authUser!.sub,
        userName: req.authUser!.name,
        userRole: req.authUser!.role,
        dayNumber,
        answers: body.answers,
        timeSpentSeconds: body.timeSpentSeconds,
        timedOut: body.timedOut,
      });

      if (!attempt) {
        throw new AppError(404, `Assessment Day ${dayNumber} not found.`);
      }

      emitAssessmentSubmitted({
        userId: attempt.userId,
        dayNumber: attempt.dayNumber,
        score: attempt.score,
        maxScore: attempt.maxScore,
        percentage: attempt.percentage,
      });

      res.status(201).json({ attempt });
    } catch (err) {
      next(err);
    }
  }
);

// Admin/Manager CRUD: Add question to a daily assessment
assessmentRouter.post(
  '/days/:dayNumber/questions',
  requireAdmin,
  async (req, res, next) => {
    try {
      const { dayNumber } = assessmentDayParamSchema.parse(req.params);
      const body = assessmentQuestionBodySchema.parse(req.body);
      if (body.correctOptionIndex >= body.options.length) {
        throw new AppError(400, 'Correct option index exceeds available options.');
      }

      const updated = await addQuestionToDay(dayNumber, {
        prompt: body.prompt,
        codeSnippet: body.codeSnippet,
        options: body.options,
        correctOptionIndex: body.correctOptionIndex,
        explanation: body.explanation,
        category: body.category,
        points: body.points,
      });
      if (!updated) {
        throw new AppError(404, `Assessment Day ${dayNumber} not found.`);
      }
      res.status(201).json({ day: updated });
    } catch (err) {
      next(err);
    }
  }
);

// Admin CRUD: Update question on a daily assessment
assessmentRouter.patch(
  '/days/:dayNumber/questions/:questionId',
  requireAdmin,
  async (req, res, next) => {
    try {
      const { dayNumber } = assessmentDayParamSchema.parse(req.params);
      const questionId = String(req.params.questionId || '').trim();
      if (!questionId) throw new AppError(400, 'Question ID is required.');

      const body = assessmentQuestionBodySchema.partial().parse(req.body);
      if (
        body.options &&
        body.correctOptionIndex !== undefined &&
        body.correctOptionIndex >= body.options.length
      ) {
        throw new AppError(400, 'Correct option index exceeds available options.');
      }

      const updated = await updateQuestionInDay(dayNumber, questionId, body);
      if (!updated) {
        throw new AppError(404, 'Assessment day or question not found.');
      }
      res.json({ day: updated });
    } catch (err) {
      next(err);
    }
  }
);

// Admin CRUD: Delete question from a daily assessment
assessmentRouter.delete(
  '/days/:dayNumber/questions/:questionId',
  requireAdmin,
  async (req, res, next) => {
    try {
      const { dayNumber } = assessmentDayParamSchema.parse(req.params);
      const questionId = String(req.params.questionId || '').trim();
      if (!questionId) throw new AppError(400, 'Question ID is required.');

      const updated = await deleteQuestionFromDay(dayNumber, questionId);
      if (!updated) {
        throw new AppError(404, 'Assessment day or question not found.');
      }
      res.json({ day: updated });
    } catch (err) {
      next(err);
    }
  }
);
