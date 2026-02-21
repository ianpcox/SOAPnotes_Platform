import { Server as SocketServer } from 'socket.io';
import { logger } from '../utils/logger';
import { authenticateSocket } from '../middleware/socket-auth';

export function setupWebSocket(io: SocketServer) {
  io.use(authenticateSocket);

  io.on('connection', (socket) => {
    const userId = (socket as any).user?.id;
    logger.info('WebSocket client connected', { userId });

    // Join user's personal room for notifications
    if (userId) {
      socket.join(`user:${userId}`);
    }

    // Handle disconnection
    socket.on('disconnect', () => {
      logger.info('WebSocket client disconnected', { userId });
    });

    // Subscribe to note updates
    socket.on('subscribe:note', (noteId: string) => {
      socket.join(`note:${noteId}`);
      logger.info('Client subscribed to note', { userId, noteId });
    });

    // Unsubscribe from note updates
    socket.on('unsubscribe:note', (noteId: string) => {
      socket.leave(`note:${noteId}`);
      logger.info('Client unsubscribed from note', { userId, noteId });
    });
  });

  // Make io available for emitting events
  (global as any).io = io;
}

export function emitToUser(userId: string, event: string, data: any) {
  const io = (global as any).io as SocketServer;
  if (io) {
    io.to(`user:${userId}`).emit(event, data);
  }
}

export function emitToNote(noteId: string, event: string, data: any) {
  const io = (global as any).io as SocketServer;
  if (io) {
    io.to(`note:${noteId}`).emit(event, data);
  }
}
