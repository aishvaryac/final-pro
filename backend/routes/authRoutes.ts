import crypto from 'node:crypto';
import { Router } from 'express';
import {
  clearAuthCookie,
  hashPassword,
  requireAuth,
  setAuthCookie,
  signAuthToken,
  verifyPassword,
  verifyTimingSafeString,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { AppError, authRateLimiter } from '../middleware/security.ts';
import {
  findFirstAdmin,
  findUserByEmail,
  findUserById,
  hasClaimedAdmin,
  updateUserProfile,
  upsertUser,
} from '../store/repository.ts';
import {
  adminClaimSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from '../validation/schemas.ts';

export const authRouter = Router();

authRouter.get('/admin-status', async (_req, res, next) => {
  try {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const adminClaimed = await hasClaimedAdmin();
    res.json({
      adminClaimed,
      envPasscodeConfigured: Boolean(envPasscode),
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/admin-claim', authRateLimiter, async (req, res, next) => {
  try {
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    const alreadyClaimed = await hasClaimedAdmin();
    if (envPasscode || alreadyClaimed) {
      throw new AppError(409, 'Administrator portal is already configured. Please sign in.');
    }

    const body = adminClaimSchema.parse(req.body);
    const cleanEmail = body.email.toLowerCase();
    const passwordHash = hashPassword(body.password);

    const profile = await upsertUser({
      id: `adm-${crypto.randomUUID().slice(0, 8)}`,
      name: body.name,
      email: cleanEmail,
      role: 'admin',
      department: 'Grievance Cell Administration',
      status: 'Active',
      passwordHash,
      createdAt: new Date().toISOString(),
    });

    const token = signAuthToken({
      sub: profile.id,
      email: profile.email,
      name: profile.name,
      role: 'admin',
      department: profile.department,
    });
    setAuthCookie(req, res, token);
    res.status(201).json({ user: profile });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/register', authRateLimiter, async (req, res, next) => {
  try {
    const body = registerSchema.parse(req.body);

    // Prevent privilege escalation via self-registration
    if (body.role && body.role !== 'student' && body.role !== 'faculty') {
      throw new AppError(403, 'Privilege escalation blocked: cannot self-assign privileged roles.');
    }

    const assignedRole = body.role === 'faculty' ? 'faculty' : 'student';
    const normalizedEmail = body.email.toLowerCase();
    const existing = await findUserByEmail(normalizedEmail);

    if (existing && (existing.role === 'admin' || existing.role === 'manager')) {
      throw new AppError(403, 'This email is reserved for campus leadership.');
    }
    if (existing && existing.passwordHash) {
      throw new AppError(409, 'An account with this email already exists. Please sign in.');
    }

    const passwordHash = hashPassword(body.password);
    const userId =
      existing?.id || `${assignedRole === 'faculty' ? 'fac' : 'stu'}-${crypto.randomUUID().slice(0, 8)}`;

    const profile = await upsertUser({
      id: userId,
      name: body.name,
      email: normalizedEmail,
      role: assignedRole,
      department: body.department,
      rollNumber: body.rollNumber || existing?.rollNumber || '',
      phone: existing?.phone || '',
      status: 'Active',
      passwordHash,
      createdAt: existing?.createdAt || new Date().toISOString(),
    });

    const token = signAuthToken({
      sub: profile.id,
      email: profile.email,
      name: profile.name,
      role: profile.role,
      department: profile.department,
    });
    setAuthCookie(req, res, token);
    res.status(201).json({ user: profile });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/login', authRateLimiter, async (req, res, next) => {
  try {
    const body = loginSchema.parse(req.body);

    if (body.role === 'admin') {
      const envPasscode = process.env.ADMIN_PASSCODE?.trim();
      const adminRecord = await findFirstAdmin();

      if (envPasscode) {
        if (!verifyTimingSafeString(body.password, envPasscode)) {
          throw new AppError(401, 'Invalid administrator credentials.');
        }
        const resolvedAdmin = adminRecord || {
          id: 'adm-env-primary',
          name: 'Admin',
          email: body.email?.toLowerCase() || 'admin@campus.edu',
          role: 'admin' as const,
          department: 'Grievance Cell Administration',
          status: 'Active' as const,
          passwordHash: '',
          createdAt: new Date().toISOString(),
        };
        if (!adminRecord) {
          await upsertUser(resolvedAdmin);
        }
        const token = signAuthToken({
          sub: resolvedAdmin.id,
          email: resolvedAdmin.email,
          name: resolvedAdmin.name,
          role: 'admin',
          department: resolvedAdmin.department,
        });
        setAuthCookie(req, res, token);
        res.json({
          user: {
            id: resolvedAdmin.id,
            name: resolvedAdmin.name,
            email: resolvedAdmin.email,
            role: 'admin',
            department: resolvedAdmin.department,
            status: resolvedAdmin.status,
            createdAt: resolvedAdmin.createdAt,
          },
        });
        return;
      }

      if (!adminRecord || !adminRecord.passwordHash) {
        throw new AppError(403, 'Administrator password has not been claimed yet.');
      }

      if (body.email && body.email.toLowerCase() !== adminRecord.email.toLowerCase()) {
        throw new AppError(401, 'Invalid administrator credentials.');
      }

      if (!verifyPassword(body.password, adminRecord.passwordHash)) {
        throw new AppError(401, 'Invalid administrator credentials.');
      }

      const token = signAuthToken({
        sub: adminRecord.id,
        email: adminRecord.email,
        name: adminRecord.name,
        role: 'admin',
        department: adminRecord.department,
      });
      setAuthCookie(req, res, token);
      res.json({
        user: {
          id: adminRecord.id,
          name: adminRecord.name,
          email: adminRecord.email,
          role: adminRecord.role,
          department: adminRecord.department,
          status: adminRecord.status,
          createdAt: adminRecord.createdAt,
        },
      });
      return;
    }

    if (!body.email) {
      throw new AppError(400, 'Email and password are required.');
    }

    const user = await findUserByEmail(body.email);
    if (!user || user.role !== body.role || !user.passwordHash) {
      throw new AppError(401, 'Invalid email, role, or password.');
    }
    if (user.status === 'Suspended') {
      throw new AppError(403, 'Your account is currently suspended. Contact campus administration.');
    }
    if (!verifyPassword(body.password, user.passwordHash)) {
      throw new AppError(401, 'Invalid email, role, or password.');
    }

    const token = signAuthToken({
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
      department: user.department,
    });
    setAuthCookie(req, res, token);
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        rollNumber: user.rollNumber,
        phone: user.phone,
        status: user.status,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.post('/logout', (req, res) => {
  clearAuthCookie(req, res);
  res.json({ loggedOut: true });
});

authRouter.get('/me', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = await findUserById(req.authUser!.sub);
    if (!user) {
      throw new AppError(404, 'User profile not found.');
    }
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        rollNumber: user.rollNumber,
        phone: user.phone,
        status: user.status,
        createdAt: user.createdAt,
      },
    });
  } catch (err) {
    next(err);
  }
});

authRouter.patch('/profile', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const updates = updateProfileSchema.parse(req.body);
    const updated = await updateUserProfile(req.authUser!.sub, updates);
    if (!updated) {
      throw new AppError(404, 'User profile not found.');
    }
    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});
