import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { UserRepository } from '../repositories/user.repository';
import { RegisterDTO, LoginDTO } from '../schemas/chat.schemas';

export interface JwtPayload {
  userId: string;
  username: string;
}

export const AuthService = {
  signToken(payload: JwtPayload): string {
    return jwt.sign(payload, env.JWT_SECRET, { expiresIn: '7d' });
  },

  verifyToken(token: string): JwtPayload {
    return jwt.verify(token, env.JWT_SECRET) as JwtPayload;
  },

  async register(dto: RegisterDTO) {
    const existing = await UserRepository.findOne({ where: { username: dto.username } });
    if (existing) {
      const err = new Error('Username already taken') as Error & { statusCode?: number };
      err.statusCode = 409;
      throw err;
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
      const err = new Error('Invalid username or password') as Error & { statusCode?: number };
      err.statusCode = 401;
      throw err;
    }

    const user = { id: found.id, username: found.username, avatarColor: found.avatarColor };
    const token = this.signToken({ userId: found.id, username: found.username });
    return { user, token };
  },

  async getMe(userId: string) {
    const found = await UserRepository.findOne({ where: { id: userId } });
    if (!found) {
      const err = new Error('User not found') as Error & { statusCode?: number };
      err.statusCode = 404;
      throw err;
    }
    return { id: found.id, username: found.username, avatarColor: found.avatarColor };
  },
};