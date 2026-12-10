import { io, type Socket } from 'socket.io-client';

let socket: Socket | null = null;

export function connectRealtimeSocket(): Socket {
  if (socket && socket.connected) {
    return socket;
  }
  if (!socket) {
    const baseUrl = import.meta.env.VITE_API_BASE_URL || undefined;
    socket = io(baseUrl, {
      withCredentials: true,
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
    });
  } else {
    socket.connect();
  }
  return socket;
}

export function disconnectRealtimeSocket(): void {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}
