import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { env } from './env';
import { User } from '../entities/User.entity';
import { Room } from '../entities/Room.entity';
import { RoomMember } from '../entities/RoomMember.entity';
import { Message } from '../entities/Message.entity';

export const AppDataSource = new DataSource({
  type: 'postgres',
  url: env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
  synchronize: false,
  logging: env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  entities: [User, Room, RoomMember, Message],
  migrations: [__dirname + '/../migrations/*{.ts,.js}'],
  extra: {
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 5000,
  },
});
