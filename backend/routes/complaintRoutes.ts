import { Router } from 'express';
import type { PublicTrackedComplaint } from '../../shared/types.ts';
import { requireAuth, requireStaff, type AuthenticatedRequest } from '../middleware/auth.ts';
import { AppError } from '../middleware/security.ts';
import {
  resolveSafeUploadPath,
  saveValidatedEvidenceFile,
  uploadEvidenceMiddleware,
} from '../middleware/upload.ts';
import { indexComplaintInPinecone } from '../services/pineconeService.ts';
import {
  emitComplaintCreated,
  emitComplaintUpdated,
  emitNotificationCreated,
} from '../services/realtime.ts';
import {
  createComplaint,
  deleteComplaint,
  findComplaintByCode,
  findComplaintById,
  findUserById,
  listComplaints,
  updateComplaint,
} from '../store/repository.ts';
import {
  complaintQuerySchema,
  createComplaintSchema,
  trackCodeParamSchema,
  updateComplaintSchema,
} from '../validation/schemas.ts';

export const complaintRouter = Router();

complaintRouter.get('/track/:code', async (req, res, next) => {
  try {
    const { code } = trackCodeParamSchema.parse(req.params);
    const found = await findComplaintByCode(code);
    if (!found) {
      throw new AppError(404, `No complaint found with ID "${code.toUpperCase()}".`);
    }
    const tracked: PublicTrackedComplaint = {
      complaintCode: found.complaintCode,
      title: found.title,
      category: found.category,
      location: found.location,
      status: found.status,
      remarks: found.remarks,
      timeline: found.timeline,
      createdAt: found.createdAt,
      hasPhoto: Boolean(found.photoDataUrl || found.photoUrl),
    };
    res.json({ complaint: tracked });
  } catch (err) {
    next(err);
  }
});

complaintRouter.post(
  '/upload',
  requireAuth,
  uploadEvidenceMiddleware.single('photo'),
  (req, res, next) => {
    try {
      if (!req.file) {
        throw new AppError(400, 'Please attach a PNG, JPG, or WEBP image file.');
      }
      const saved = saveValidatedEvidenceFile(req.file);
      res.status(201).json(saved);
    } catch (err) {
      next(err);
    }
  }
);

complaintRouter.get('/uploads/:filename', (req, res, next) => {
  try {
    const filename = String(req.params.filename || '');
    const safePath = resolveSafeUploadPath(filename);
    if (!safePath) {
      throw new AppError(404, 'Uploaded file not found.');
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(safePath);
  } catch (err) {
    next(err);
  }
});

complaintRouter.get('/', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const query = complaintQuerySchema.parse(req.query);
    const role = req.authUser!.role;

    const items = await listComplaints({
      studentId: role === 'student' || role === 'faculty' ? req.authUser!.sub : undefined,
      department: role === 'manager' ? req.authUser!.department : undefined,
      status: query.status,
      category: query.category,
      search: query.search,
    });
    res.json({ complaints: items });
  } catch (err) {
    next(err);
  }
});

complaintRouter.post('/', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const body = createComplaintSchema.parse(req.body);
    const user = await findUserById(req.authUser!.sub);
    if (!user) {
      throw new AppError(401, 'Account not found.');
    }

    const { complaint, notification } = await createComplaint({
      title: body.title,
      category: body.category,
      location: body.location,
      description: body.description,
      priority: body.priority,
      photoDataUrl: body.photoDataUrl,
      photoUrl: body.photoUrl,
      studentId: user.id,
      studentName: user.name,
      studentEmail: user.email,
      studentDepartment: user.department,
    });

    emitComplaintCreated(complaint);
    emitNotificationCreated(notification);
    void indexComplaintInPinecone(complaint).catch(() => undefined);

    res.status(201).json({ complaint });
  } catch (err) {
    next(err);
  }
});

complaintRouter.patch('/:id', requireStaff, async (req, res, next) => {
  try {
    const id = String(req.params.id || '').trim();
    if (!id) throw new AppError(400, 'Complaint ID is required.');
    const body = updateComplaintSchema.parse(req.body);

    const updated = await updateComplaint(id, body);
    if (!updated) {
      throw new AppError(404, 'Complaint not found.');
    }

    emitComplaintUpdated(updated.complaint);
    if (updated.notification) {
      emitNotificationCreated(updated.notification);
    }

    res.json({ complaint: updated.complaint });
  } catch (err) {
    next(err);
  }
});

complaintRouter.delete('/:id', requireAuth, async (req: AuthenticatedRequest, res, next) => {
  try {
    const id = String(req.params.id || '').trim();
    const existing = await findComplaintById(id);
    if (!existing) {
      throw new AppError(404, 'Complaint not found.');
    }
    if (req.authUser!.role !== 'admin') {
      if (existing.studentId !== req.authUser!.sub) {
        throw new AppError(403, 'You can only withdraw your own complaints.');
      }
      if (existing.status !== 'Submitted') {
        throw new AppError(400, 'Only complaints in Submitted state can be withdrawn.');
      }
    }
    await deleteComplaint(id);
    res.json({ deleted: true });
  } catch (err) {
    next(err);
  }
});
