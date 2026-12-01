import { AppDataSource } from '../config/data-source';
import { Message } from '../entities/Message.entity';

export interface CursorPageParams {
  roomId: string;
  limit: number;
  beforeCreatedAt?: string;
  beforeId?: string;
}

export const MessageRepository = AppDataSource.getRepository(Message).extend({
  async findRoomHistory({
    roomId,
    limit,
    beforeCreatedAt,
    beforeId,
  }: CursorPageParams): Promise<Message[]> {
    const qb = this.createQueryBuilder('m')
      .innerJoin('m.sender', 'u')
      .select([
        'm.id',
        'm.roomId',
        'm.senderId',
        'm.clientNonce',
        'm.content',
        'm.createdAt',
        'u.username',
        'u.avatarColor',
      ])
      .where('m.roomId = :roomId', { roomId })
      .orderBy('m.createdAt', 'DESC')
      .addOrderBy('m.id', 'DESC')
      .limit(limit);

    if (beforeCreatedAt && beforeId) {
      qb.andWhere('(m.createdAt, m.id) < (:beforeCreatedAt, :beforeId)', {
        beforeCreatedAt,
        beforeId,
      });
    }

    return qb.getMany();
  },
});