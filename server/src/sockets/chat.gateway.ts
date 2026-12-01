import { Server, Socket } from 'socket.io';
import {
  RoomIdParamSchema,
  SendMessageSchema,
  TypingSchema,
} from '../schemas/chat.schemas';
import { RoomMemberRepository } from '../repositories/room.repository';
import { ChatService } from '../services/chat.service';
import { PresenceService } from '../services/presence.service';
import { authenticateSocket, SocketUserData } from './socket.auth';

type AckCallback = (response: { ok: boolean; error?: string; data?: unknown }) => void;

export function registerChatGateway(io: Server): void {
  io.use(authenticateSocket);

  io.on('connection', async (socket: Socket) => {
    const user = socket.data.user as SocketUserData;

    const roomIds = await RoomMemberRepository.getUserRoomIds(user.userId);
    for (const roomId of roomIds) {
      await socket.join(`room:${roomId}`);
    }

    const becameOnline = PresenceService.addConnection(user.userId, socket.id);
    if (becameOnline) {
      io.emit('presence:update', { userId: user.userId, status: 'online' });
    }

    socket.on('room:join', async (rawPayload: unknown, ack?: AckCallback) => {
      try {
        const { roomId } = RoomIdParamSchema.parse(rawPayload);
        const isMember = await RoomMemberRepository.isMember(roomId, user.userId);
        if (!isMember) {
          ack?.({ ok: false, error: 'Forbidden' });
          return;
        }
        await socket.join(`room:${roomId}`);
        ack?.({ ok: true });
      } catch {
        ack?.({ ok: false, error: 'Invalid roomId' });
      }
    });

    socket.on('message:send', async (rawPayload: unknown, ack?: AckCallback) => {
      try {
        const dto = SendMessageSchema.parse(rawPayload);
        const message = await ChatService.persistMessage(
          user.userId,
          user.username,
          user.avatarColor,
          dto,
        );

        io.to(`room:${dto.roomId}`).emit('message:new', message);
        ack?.({ ok: true, data: message });
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Message rejected';
        ack?.({ ok: false, error: msg });
      }
    });

    socket.on('typing:update', (rawPayload: unknown) => {
      const parsed = TypingSchema.safeParse(rawPayload);
      if (!parsed.success) return;

      const { roomId, isTyping } = parsed.data;
      if (!socket.rooms.has(`room:${roomId}`)) return;

      socket.to(`room:${roomId}`).emit('typing:update', {
        roomId,
        userId: user.userId,
        username: user.username,
        isTyping,
      });
    });

    socket.on('disconnect', () => {
      const wentOffline = PresenceService.removeConnection(user.userId, socket.id);
      if (wentOffline) {
        io.emit('presence:update', { userId: user.userId, status: 'offline' });
      }
    });
  });
}