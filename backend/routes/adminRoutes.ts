import { Router } from 'express';
import {
  requireAdmin,
  requireAuth,
  requireStaff,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { AppError } from '../middleware/security.ts';
import {
  getAdminAnalytics,
  getCampusSettings,
  getStorageEngine,
  listAllUsers,
  listNotifications,
  markNotificationsRead,
  updateCampusSettings,
  updateUserRole,
  updateUserStatus,
} from '../store/repository.ts';
import {
  updateSettingsSchema,
  updateUserRoleSchema,
  updateUserStatusSchema,
} from '../validation/schemas.ts';

export const notificationRouter = Router();

notificationRouter.get('/', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const notifications = await listNotifications(req.authUser!.sub);
    res.json({ notifications });
  } catch (err) {
    next(err);
  }
});

notificationRouter.patch('/read', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    await markNotificationsRead(req.authUser!.sub);
    res.json({ ok: true });
  } catch (err) {
    next(err);
  }
});

export const adminRouter = Router();

adminRouter.get('/analytics', requireStaff, async (_req, res, next) => {
  try {
    const analytics = await getAdminAnalytics();
    res.json({ analytics, storageEngine: getStorageEngine() });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/users', requireStaff, async (_req, res, next) => {
  try {
    const users = await listAllUsers();
    res.json({ users });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/users/:id/status', requireAdmin, async (req, res, next) => {
  try {
    const id = String(req.params.id || '').trim();
    const { status } = updateUserStatusSchema.parse(req.body);
    const updated = await updateUserStatus(id, status);
    if (!updated) {
      throw new AppError(404, 'User not found.');
    }
    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/users/:id/role', requireAdmin, async (req, res, next) => {
  try {
    const id = String(req.params.id || '').trim();
    const { role } = updateUserRoleSchema.parse(req.body);
    const updated = await updateUserRole(id, role);
    if (!updated) {
      throw new AppError(404, 'User not found.');
    }
    res.json({ user: updated });
  } catch (err) {
    next(err);
  }
});

adminRouter.get('/settings', requireStaff, async (_req, res, next) => {
  try {
    const settings = await getCampusSettings();
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});

adminRouter.patch('/settings', requireAdmin, async (req, res, next) => {
  try {
    const updates = updateSettingsSchema.parse(req.body);
    const settings = await updateCampusSettings(updates);
    res.json({ settings });
  } catch (err) {
    next(err);
  }
});
