import { Router } from 'express';
import { requireAuth, type AuthenticatedRequest } from '../middleware/auth.ts';
import { aiRateLimiter, AppError } from '../middleware/security.ts';
import { generateAiAssistance } from '../services/aiService.ts';
import {
  getPineconeStatus,
  searchVectorsWithTenantIsolation,
} from '../services/pineconeService.ts';
import { aiPromptSchema, aiSemanticSearchSchema } from '../validation/schemas.ts';

export const aiRouter = Router();

aiRouter.get('/status', requireAuth, (_req, res) => {
  const geminiConfigured = Boolean(
    process.env.GEMINI_API_KEY?.trim() &&
      process.env.GEMINI_API_KEY.trim() !== 'MY_GEMINI_API_KEY'
  );
  const pinecone = getPineconeStatus();
  res.json({
    geminiConfigured,
    pinecone,
  });
});

aiRouter.post(
  '/assist',
  requireAuth,
  aiRateLimiter,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const body = aiPromptSchema.parse(req.body);
      if (
        body.mode === 'admin-summary' &&
        req.authUser!.role !== 'admin' &&
        req.authUser!.role !== 'manager'
      ) {
        throw new AppError(403, 'Admin summary mode requires Admin or Manager role.');
      }

      const result = await generateAiAssistance({
        prompt: body.prompt,
        mode: body.mode,
        userRole: req.authUser!.role,
      });

      res.json({ result });
    } catch (err) {
      next(err);
    }
  }
);

aiRouter.post(
  '/semantic-search',
  requireAuth,
  aiRateLimiter,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const body = aiSemanticSearchSchema.parse(req.body);
      const hits = await searchVectorsWithTenantIsolation({
        query: body.query,
        topK: body.topK,
        authUser: {
          sub: req.authUser!.sub,
          role: req.authUser!.role,
          department: req.authUser!.department,
        },
      });
      res.json({ hits });
    } catch (err) {
      next(err);
    }
  }
);
