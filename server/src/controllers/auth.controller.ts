import { Request, Response, NextFunction, CookieOptions } from 'express';
import { env } from '../config/env';
import { RegisterSchema, LoginSchema } from '../schemas/chat.schemas';
import { AuthService } from '../services/auth.service';
import { AuthenticatedRequest, COOKIE_NAME } from '../middleware/auth.middleware';

function getCookieOptions(): CookieOptions {
  const isProd = env.NODE_ENV === 'production';
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  };
}

export const AuthController = {
  async register(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = RegisterSchema.parse(req.body);
      const { user, token } = await AuthService.register(dto);
      res.cookie(COOKIE_NAME, token, getCookieOptions());
      res.status(201).json({ user, socketToken: token });
    } catch (err) {
      next(err);
    }
  },

  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const dto = LoginSchema.parse(req.body);
      const { user, token } = await AuthService.login(dto);
      res.cookie(COOKIE_NAME, token, getCookieOptions());
      res.status(200).json({ user, socketToken: token });
    } catch (err) {
      next(err);
    }
  },

  logout(_req: Request, res: Response): void {
    res.clearCookie(COOKIE_NAME, getCookieOptions());
    res.status(204).send();
  },

  async me(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await AuthService.getMe(req.user!.userId);
      const socketToken = AuthService.signToken({ userId: user.id, username: user.username });
      res.status(200).json({ user, socketToken });
    } catch (err) {
      next(err);
    }
  },
};