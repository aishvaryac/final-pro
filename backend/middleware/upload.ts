import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { AppError } from './security.ts';

export const UPLOADS_DIR = process.env.SPARKDESK_UPLOADS_DIR
  ? path.resolve(process.env.SPARKDESK_UPLOADS_DIR)
  : path.resolve(process.cwd(), 'uploads');
const MAX_UPLOAD_BYTES = 2.5 * 1024 * 1024;

const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const ALLOWED_EXTENSIONS = new Set(['.png', '.jpg', '.jpeg', '.webp']);

function detectMagicMime(buf: Buffer): 'image/png' | 'image/jpeg' | 'image/webp' | null {
  if (buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return 'image/png';
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return 'image/jpeg';
  }
  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }
  return null;
}

export const uploadEvidenceMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const base = path.basename(file.originalname || '');
    // Reject path traversal sequences or executable extensions
    if (
      base.includes('..') ||
      /\.(exe|sh|bat|cmd|js|mjs|cjs|php|py|rb|pl|svg|html|htm)$/i.test(base)
    ) {
      cb(new AppError(400, 'Prohibited file type or filename detected.'));
      return;
    }
    if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
      cb(new AppError(400, 'Only PNG, JPG, or WEBP image uploads are allowed.'));
      return;
    }
    cb(null, true);
  },
});

export function saveValidatedEvidenceFile(file: Express.Multer.File): {
  filename: string;
  url: string;
  mimeType: string;
} {
  const detectedMime = detectMagicMime(file.buffer);
  if (!detectedMime) {
    throw new AppError(400, 'File signature does not match a valid PNG, JPG, or WEBP image.');
  }

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const safeExt =
    detectedMime === 'image/png' ? '.png' : detectedMime === 'image/webp' ? '.webp' : '.jpg';
  const safeFilename = `${crypto.randomUUID()}${safeExt}`;
  const resolvedTarget = path.resolve(UPLOADS_DIR, safeFilename);
  if (!resolvedTarget.startsWith(UPLOADS_DIR + path.sep)) {
    throw new AppError(400, 'Invalid upload destination path.');
  }

  fs.writeFileSync(resolvedTarget, file.buffer);
  return {
    filename: safeFilename,
    url: `/api/complaints/uploads/${safeFilename}`,
    mimeType: detectedMime,
  };
}

export function resolveSafeUploadPath(requestedFilename: string): string | null {
  if (!/^[0-9a-f-]+\.(png|jpg|webp)$/i.test(requestedFilename)) {
    return null;
  }
  const resolved = path.resolve(UPLOADS_DIR, requestedFilename);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return null;
  }
  if (!fs.existsSync(resolved)) {
    return null;
  }
  return resolved;
}
