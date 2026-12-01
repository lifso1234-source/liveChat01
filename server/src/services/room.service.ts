import { AppDataSource } from '../config/data-source';
import { Room } from '../entities/Room.entity';
import { RoomMember } from '../entities/RoomMember.entity';
import { RoomMemberRepository, RoomRepository } from '../repositories/room.repository';
import { CreateRoomDTO } from '../schemas/chat.schemas';
import { HttpError } from './auth.service';

export const RoomService = {
  async listForUser(userId: string) {
    return RoomRepository.findAccessibleRooms(userId);
  },

  async createRoom(userId: string, dto: CreateRoomDTO): Promise<Room> {
    return AppDataSource.transaction(async (manager) => {
      const room = manager.create(Room, {
        name: dto.name,
        isPrivate: dto.isPrivate,
        createdById: userId,
      });
      const savedRoom = await manager.save(room);

      const ownerMembership = manager.create(RoomMember, {
        roomId: savedRoom.id,
        userId,
        role: 'owner',
      });
      await manager.save(ownerMembership);

      return savedRoom;
    });
  },

  async joinRoom(userId: string, roomId: string): Promise<void> {
    const room = await RoomRepository.findOne({ where: { id: roomId } });
    if (!room) {
      throw new HttpError(404, 'Room not found');
    }
    if (room.isPrivate) {
      const member = await RoomMemberRepository.isMember(roomId, userId);
      if (!member) {
        throw new HttpError(403, 'Private room requires invitation');
      }
      return;
    }

    await RoomMemberRepository.createQueryBuilder()
      .insert()
      .into(RoomMember)
      .values({ roomId, userId, role: 'member' })
      .orIgnore()
      .execute();
  },

  async assertMembership(userId: string, roomId: string): Promise<void> {
    const member = await RoomMemberRepository.isMember(roomId, userId);
    if (!member) {
      throw new HttpError(403, 'Not a member of this room');
    }
  },
};