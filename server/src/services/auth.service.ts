import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { UserRepository } from '../repositories/user.repository';
import { RegisterDTO, LoginDTO } from '../schemas/chat.schemas';

export class HttpError extends Error {
  constructor(
    public readonly statusCode: number,
    message: string,
  ) {
    super(message);
    this.name = 'HttpError';
  }
}

export interface AuthTokenPayload {
  userId: string;
  username: string;
}

export const AuthService = {
  signToken(payload: AuthTokenPayload): string {
    return jwt.sign(payload, env.JWT_SECRET, { expiresIn: '7d' });
  },

  verifyToken(token: string): AuthTokenPayload {
    return jwt.verify(token, env.JWT_SECRET) as AuthTokenPayload;
  },

  async register(dto: RegisterDTO) {
    const existing = await UserRepository.findOne({ where: { username: dto.username } });
    if (existing) {
      throw new HttpError(409, 'Username already taken');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const created = UserRepository.create({
      username: dto.username,
      passwordHash,
      avatarColor: dto.avatarColor ?? '#3b82f6',
    });
    const saved = await UserRepository.save(created);

    const user = { id: saved.id, username: saved.username, avatarColor: saved.avatarColor };
    const token = this.signToken({ userId: saved.id, username: saved.username });
    return { user, token };
  },

  async login(dto: LoginDTO) {
    const found = await UserRepository.createQueryBuilder('u')
      .addSelect('u.passwordHash')
      .where('u.username = :username', { username: dto.username })
      .getOne();

    if (!found || !(await bcrypt.compare(dto.password, found.passwordHash))) {
      throw new HttpError(401, 'Invalid username or password');
    }

    const user = { id: found.id, username: found.username, avatarColor: found.avatarColor };
    const token = this.signToken({ userId: found.id, username: found.username });
    return { user, token };
  },

  async getMe(userId: string) {
    const found = await UserRepository.findOne({ where: { id: userId } });
    if (!found) {
      throw new HttpError(404, 'User not found');
    }
    return { id: found.id, username: found.username, avatarColor: found.avatarColor };
  },
};