import { AppDataSource } from '../config/data-source';
import { Room } from '../entities/Room.entity';
import { RoomMember } from '../entities/RoomMember.entity';

export const RoomRepository = AppDataSource.getRepository(Room).extend({
  async findAccessibleRooms(userId: string): Promise<Array<Room & { isMember: boolean }>> {
    const rooms = await this.createQueryBuilder('r')
      .leftJoin('r.members', 'rm', 'rm.userId = :userId', { userId })
      .select([
        'r.id',
        'r.name',
        'r.isPrivate',
        'r.createdById',
        'r.createdAt',
        'rm.userId',
      ])
      .where('r.isPrivate = false OR rm.userId IS NOT NULL')
      .orderBy('r.createdAt', 'ASC')
      .getMany();

    return rooms.map((r) => ({
      ...r,
      isMember: Array.isArray(r.members) && r.members.length > 0,
    }));
  },
});

export const RoomMemberRepository = AppDataSource.getRepository(RoomMember).extend({
  async isMember(roomId: string, userId: string): Promise<boolean> {
    const count = await this.count({ where: { roomId, userId } });
    return count > 0;
  },

  async getUserRoomIds(userId: string): Promise<string[]> {
    const rows = await this.createQueryBuilder('rm')
      .select('rm.roomId', 'roomId')
      .where('rm.userId = :userId', { userId })
      .getRawMany<{ roomId: string }>();

    return rows.map((row) => row.roomId);
  },
});