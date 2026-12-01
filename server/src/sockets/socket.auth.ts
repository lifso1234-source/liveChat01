import { Socket } from 'socket.io';
import { AuthService } from '../services/auth.service';
import { UserRepository } from '../repositories/user.repository';
import { COOKIE_NAME } from '../middleware/auth.middleware';

export interface SocketUserData {
  userId: string;
  username: string;
  avatarColor: string;
}

function getCookieValue(rawCookie: string | undefined, name: string): string | undefined {
  if (!rawCookie) return undefined;
  const match = rawCookie.split(';').map((c) => c.trim()).find((c) => c.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : undefined;
}

export async function authenticateSocket(
  socket: Socket,
  next: (err?: Error) => void,
): Promise<void> {
  try {
    const authToken =
      typeof socket.handshake.auth?.token === 'string' ? socket.handshake.auth.token : undefined;
    const cookieToken = getCookieValue(socket.handshake.headers.cookie, COOKIE_NAME);
    const token = authToken || cookieToken;

    if (!token) {
      next(new Error('Unauthorized: missing auth token'));
      return;
    }

    const payload = AuthService.verifyToken(token);
    const user = await UserRepository.findOne({ where: { id: payload.userId } });
    if (!user) {
      next(new Error(`Unauthorized: user not found (${payload.userId})`));
      return;
    }

    socket.data.user = {
      userId: user.id,
      username: user.username,
      avatarColor: user.avatarColor,
    } satisfies SocketUserData;

    next();
  } catch (err) {
    const reason = err instanceof Error ? err.message : String(err);
    console.error('[SocketAuthError]', reason);
    next(new Error(`Unauthorized: ${reason}`));
  }
}