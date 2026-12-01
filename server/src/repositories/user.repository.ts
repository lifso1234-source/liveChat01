import { AppDataSource } from '../config/data-source';
import { User } from '../entities/User.entity';

export const UserRepository = AppDataSource.getRepository(User).extend({
  async findByUsernameWithPassword(username: string): Promise<User | null> {
    return this.createQueryBuilder('u')
      .select(['u.id', 'u.username', 'u.avatarColor', 'u.createdAt'])
      .addSelect('u.passwordHash')
      .where('u.username = :username', { username })
      .getOne();
  },
});