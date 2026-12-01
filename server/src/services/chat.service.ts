import { Message } from '../entities/Message.entity';
import { MessageRepository, CursorPageParams } from '../repositories/message.repository';
import { RoomMemberRepository } from '../repositories/room.repository';
import { SendMessageDTO } from '../schemas/chat.schemas';
import { HttpError } from './auth.service';
import { RoomService } from './room.service';

export interface OutboundMessageDTO {
  id: string;
  roomId: string;
  senderId: string;
  senderUsername: string;
  senderAvatarColor: string;
  clientNonce: string;
  content: string;
  createdAt: string;
}

export const ChatService = {
  async getHistory(userId: string, params: CursorPageParams): Promise<OutboundMessageDTO[]> {
    await RoomService.assertMembership(userId, params.roomId);
    const rows = await MessageRepository.findRoomHistory(params);

    return rows.reverse().map((m) => ({
      id: m.id,
      roomId: m.roomId,
      senderId: m.senderId,
      senderUsername: m.sender.username,
      senderAvatarColor: m.sender.avatarColor,
      clientNonce: m.clientNonce,
      content: m.content,
      createdAt: m.createdAt.toISOString(),
    }));
  },

  async persistMessage(
    senderId: string,
    senderUsername: string,
    senderAvatarColor: string,
    dto: SendMessageDTO,
  ): Promise<OutboundMessageDTO> {
    const isMember = await RoomMemberRepository.isMember(dto.roomId, senderId);
    if (!isMember) {
      throw new HttpError(403, 'Not authorized to post in this room');
    }

    await MessageRepository.createQueryBuilder()
      .insert()
      .into(Message)
      .values({
        roomId: dto.roomId,
        senderId,
        clientNonce: dto.clientNonce,
        content: dto.content,
      })
      .orIgnore()
      .execute();

    const saved = await MessageRepository.findOne({
      where: { senderId, clientNonce: dto.clientNonce },
    });

    if (!saved) {
      throw new HttpError(500, 'Failed to persist message');
    }

    return {
      id: saved.id,
      roomId: saved.roomId,
      senderId: saved.senderId,
      senderUsername,
      senderAvatarColor,
      clientNonce: saved.clientNonce,
      content: saved.content,
      createdAt: saved.createdAt.toISOString(),
    };
  },
};