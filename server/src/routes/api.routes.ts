import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { AuthController } from '../controllers/auth.controller';
import { RoomController } from '../controllers/room.controller';
import { requireAuth } from '../middleware/auth.middleware';

export const apiRouter = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
});

apiRouter.post('/auth/register', authLimiter, AuthController.register);
apiRouter.post('/auth/login', authLimiter, AuthController.login);
apiRouter.post('/auth/logout', AuthController.logout);
apiRouter.get('/auth/me', requireAuth, AuthController.me);

apiRouter.get('/rooms', requireAuth, RoomController.list);
apiRouter.post('/rooms', requireAuth, RoomController.create);
apiRouter.post('/rooms/:roomId/join', requireAuth, RoomController.join);
apiRouter.get('/rooms/:roomId/messages', requireAuth, RoomController.history);