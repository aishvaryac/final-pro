import type { Server as HttpServer } from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import type { ComplaintRecord, NotificationItem, UserRole } from '../../shared/types.ts';
import { extractTokenFromCookieHeader, verifyAuthToken } from '../middleware/auth.ts';

let ioInstance: SocketIOServer | null = null;

export function attachSocketServer(httpServer: HttpServer): SocketIOServer {
  const allowedOrigin = process.env.FRONTEND_ORIGIN?.trim();
  const io = new SocketIOServer(httpServer, {
    cors: allowedOrigin
      ? {
          origin: allowedOrigin,
          credentials: true,
        }
      : {
          origin: true,
          credentials: true,
        },
  });

  io.use((socket, next) => {
    const cookieHeader = socket.handshake.headers.cookie;
    const cookieToken = extractTokenFromCookieHeader(cookieHeader);
    const handshakeToken =
      typeof socket.handshake.auth?.token === 'string' ? socket.handshake.auth.token : null;
    const token = cookieToken || handshakeToken;

    if (!token) {
      next(new Error('Authentication required for real-time updates.'));
      return;
    }

    const payload = verifyAuthToken(token);
    if (!payload) {
      next(new Error('Invalid or expired session token.'));
      return;
    }

    socket.data.user = payload;
    next();
  });

  io.on('connection', (socket) => {
    const user = socket.data.user as { sub: string; role: UserRole; department: string } | undefined;
    if (!user) {
      socket.disconnect(true);
      return;
    }

    socket.join(`user:${user.sub}`);
    socket.join(`role:${user.role}`);
    if (user.department) {
      socket.join(`dept:${user.department}`);
    }

    socket.emit('socket:connected', {
      userId: user.sub,
      role: user.role,
      connectedAt: new Date().toISOString(),
    });
  });

  ioInstance = io;
  return io;
}

export function getSocketServer(): SocketIOServer | null {
  return ioInstance;
}

export function emitComplaintCreated(complaint: ComplaintRecord): void {
  if (!ioInstance) return;
  ioInstance.to('role:admin').to('role:manager').emit('complaint:created', complaint);
  ioInstance.to(`user:${complaint.studentId}`).emit('complaint:created', complaint);
}

export function emitComplaintUpdated(complaint: ComplaintRecord): void {
  if (!ioInstance) return;
  ioInstance.to('role:admin').to('role:manager').emit('complaint:updated', complaint);
  ioInstance.to(`user:${complaint.studentId}`).emit('complaint:updated', complaint);
}

export function emitNotificationCreated(notification: NotificationItem): void {
  if (!ioInstance) return;
  ioInstance.to(`user:${notification.userId}`).emit('notification:new', notification);
}

export function emitAssessmentSubmitted(payload: {
  userId: string;
  dayNumber: number;
  score: number;
  maxScore: number;
  percentage: number;
}): void {
  if (!ioInstance) return;
  ioInstance.to(`user:${payload.userId}`).emit('assessment:submitted', payload);
  ioInstance.to('role:admin').to('role:manager').emit('assessment:submitted', payload);
}
