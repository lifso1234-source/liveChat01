const userSockets = new Map<string, Set<string>>();

export const PresenceService = {
  addConnection(userId: string, socketId: string): boolean {
    let sockets = userSockets.get(userId);
    const wasOffline = !sockets || sockets.size === 0;
    if (!sockets) {
      sockets = new Set<string>();
      userSockets.set(userId, sockets);
    }
    sockets.add(socketId);
    return wasOffline;
  },

  removeConnection(userId: string, socketId: string): boolean {
    const sockets = userSockets.get(userId);
    if (!sockets) return false;
    sockets.delete(socketId);
    if (sockets.size === 0) {
      userSockets.delete(userId);
      return true;
    }
    return false;
  },

  getOnlineUserIds(): string[] {
    return Array.from(userSockets.keys());
  },
};