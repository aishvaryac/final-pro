import type { NextFunction, Request, Response } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { ZodError } from 'zod';

export const helmetMiddleware = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
      imgSrc: ["'self'", 'data:', 'blob:'],
      connectSrc: ["'self'", 'ws:', 'wss:', 'https://fonts.googleapis.com', 'https://fonts.gstatic.com'],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      formAction: ["'self'"],
      frameAncestors: ["'self'", 'https://aistudio.google.com', 'https://*.google.com'],
    },
  },
  crossOriginEmbedderPolicy: false,
  frameguard: false,
});

const UNSAFE_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

function sanitizeValue(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value !== null && typeof value === 'object') {
    const clean: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (UNSAFE_KEYS.has(key)) continue;
      if (key.startsWith('$') || key.includes('.')) {
        continue;
      }
      clean[key] = sanitizeValue(val);
    }
    return clean;
  }
  return value;
}

function hasNoSqlOperators(value: unknown): boolean {
  if (Array.isArray(value)) {
    return value.some(hasNoSqlOperators);
  }
  if (value !== null && typeof value === 'object') {
    for (const [key, val] of Object.entries(value as Record<string, unknown>)) {
      if (key.startsWith('$') || key.includes('.')) return true;
      if (hasNoSqlOperators(val)) return true;
    }
  }
  return false;
}

export function sanitizeNoSqlInjection(req: Request, res: Response, next: NextFunction): void {
  if (hasNoSqlOperators(req.body) || hasNoSqlOperators(req.query) || hasNoSqlOperators(req.params)) {
    res.status(400).json({ error: 'Invalid input: prohibited query operators detected.' });
    return;
  }

  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeValue(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    const cleanQuery = sanitizeValue(req.query) as Record<string, unknown>;
    for (const key of Object.keys(req.query)) {
      if (!(key in cleanQuery)) {
        delete (req.query as Record<string, unknown>)[key];
      }
    }
  }
  if (req.params && typeof req.params === 'object') {
    const cleanParams = sanitizeValue(req.params) as Record<string, string>;
    for (const key of Object.keys(req.params)) {
      if (key in cleanParams) {
        req.params[key] = cleanParams[key];
      }
    }
  }
  next();
}

export function csrfOriginGuard(req: Request, res: Response, next: NextFunction): void {
  const safeMethods = new Set(['GET', 'HEAD', 'OPTIONS']);
  if (safeMethods.has(req.method)) {
    next();
    return;
  }

  // Only enforce strict browser origin check if browser Origin header is present
  const origin = req.headers.origin;
  if (!origin) {
    next();
    return;
  }

  const allowedOrigin = process.env.FRONTEND_ORIGIN?.trim();
  const forwardedHost = req.headers['x-forwarded-host'];
  const hostHeader = (typeof forwardedHost === 'string' ? forwardedHost.split(',')[0].trim() : '') || req.headers.host;

  try {
    const originUrl = new URL(origin);
    if (allowedOrigin && origin === allowedOrigin) {
      next();
      return;
    }
    if (hostHeader && originUrl.host === hostHeader) {
      next();
      return;
    }
    if (req.headers['x-requested-with'] === 'XMLHttpRequest') {
      next();
      return;
    }
  } catch {
    // Malformed origin rejected below
  }

  res.status(403).json({ error: 'Cross-origin state mutation blocked by CSRF protection.' });
}

export const globalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.GLOBAL_RATE_LIMIT_MAX) || 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests from this IP. Please try again later.' },
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: Number(process.env.AUTH_RATE_LIMIT_MAX) || 35,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please wait before trying again.' },
});

export const aiRateLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: Number(process.env.AI_RATE_LIMIT_MAX) || 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'AI rate limit exceeded. Please wait a minute before making another AI request.' },
});

export class AppError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof ZodError) {
    const firstIssue = err.issues[0];
    res.status(400).json({
      error: firstIssue ? `${firstIssue.path.join('.') || 'input'}: ${firstIssue.message}` : 'Validation failed.',
      issues: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({ error: err.message });
    return;
  }

  const anyErr = err as { name?: string; code?: string; status?: number; message?: string };
  if (anyErr?.name === 'MulterError') {
    const msg =
      anyErr.code === 'LIMIT_FILE_SIZE'
        ? 'Uploaded file exceeds the 2.5 MB limit.'
        : anyErr.message || 'Invalid file upload.';
    res.status(400).json({ error: msg });
    return;
  }

  if (anyErr?.name === 'SyntaxError' && 'body' in anyErr) {
    res.status(400).json({ error: 'Malformed JSON payload.' });
    return;
  }

  console.error('Unhandled backend error:', {
    name: anyErr?.name || 'Error',
    message: anyErr?.message || 'Unknown internal error',
  });

  res.status(500).json({
    error: 'An unexpected server error occurred. Please try again shortly.',
  });
}
