import { Response, NextFunction } from 'express';
import { AuthenticatedRequest } from '../middleware/auth.middleware';
import {
  CreateRoomSchema,
  CursorQuerySchema,
  RoomIdParamSchema,
} from '../schemas/chat.schemas';
import { RoomService } from '../services/room.service';
import { ChatService } from '../services/chat.service';
import { PresenceService } from '../services/presence.service';

export const RoomController = {
  async list(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const rooms = await RoomService.listForUser(req.user!.userId);
      res.status(200).json({ rooms, onlineUserIds: PresenceService.getOnlineUserIds() });
    } catch (err) {
      next(err);
    }
  },

  async create(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = CreateRoomSchema.parse(req.body);
      const room = await RoomService.createRoom(req.user!.userId, dto);
      res.status(201).json({ room: { ...room, isMember: true } });
    } catch (err) {
      next(err);
    }
  },

  async join(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { roomId } = RoomIdParamSchema.parse(req.params);
      await RoomService.joinRoom(req.user!.userId, roomId);
      res.status(204).send();
    } catch (err) {
      next(err);
    }
  },

  async history(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const { roomId } = RoomIdParamSchema.parse(req.params);
      const query = CursorQuerySchema.parse(req.query);
      const messages = await ChatService.getHistory(req.user!.userId, {
        roomId,
        ...query,
      });
      res.status(200).json({ messages });
    } catch (err) {
      next(err);
    }
  },
};