import React, { useState, useEffect, useCallback } from 'react';
import { apiClient, extractApiError } from '../../api/axios';
import { useSocket } from '../../hooks/useSocket';
import { useRoomChat } from '../../hooks/useRoomChat';
import type { RoomItem, SafeUser } from '../../types/chat.types';
import { ChatWindow } from '../chat/ChatWindow';
import { PresenceCanvas } from '../spatial/PresenceCanvas';
import { ErrorBoundary } from './ErrorBoundary';

interface AppShellProps {
  user: SafeUser;
  socketToken: string | null;
  onLogout: () => Promise<void>;
}

export function AppShell({ user, socketToken, onLogout }: AppShellProps) {
  const { socket, connected, socketError } = useSocket(socketToken);
  const [rooms, setRooms] = useState<RoomItem[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [onlineIds, setOnlineIds] = useState<Set<string>>(new Set([user.id]));
  const [newRoomName, setNewRoomName] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);

  const activeRoom = rooms.find((r) => r.id === activeRoomId) ?? null;
  const chat = useRoomChat(activeRoom?.isMember ? activeRoom.id : null, socket, user);

  const fetchRooms = useCallback(async () => {
    try {
      const res = await apiClient.get<{ rooms: RoomItem[]; onlineUserIds: string[] }>('/rooms');
      setRooms(res.data.rooms);
      setOnlineIds(new Set([...res.data.onlineUserIds, user.id]));
      if (!activeRoomId && res.data.rooms.length > 0) {
        const firstJoined = res.data.rooms.find((r) => r.isMember) ?? res.data.rooms[0];
        setActiveRoomId(firstJoined.id);
      }
    } catch (err) {
      setRoomError(extractApiError(err));
    }
  }, [activeRoomId, user.id]);

  useEffect(() => {
    void fetchRooms();
  }, [fetchRooms]);

  useEffect(() => {
    if (!socket) return;
    const onPresence = (evt: { userId: string; status: 'online' | 'offline' }) => {
      setOnlineIds((prev) => {
        const next = new Set(prev);
        if (evt.status === 'online') next.add(evt.userId);
        else if (evt.userId !== user.id) next.delete(evt.userId);
        return next;
      });
    };
    socket.on('presence:update', onPresence);
    return () => {
      socket.off('presence:update', onPresence);
    };
  }, [socket, user.id]);

  const handleCreateRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoomName.trim()) return;
    setRoomError(null);
    try {
      const res = await apiClient.post<{ room: RoomItem }>('/rooms', {
        name: newRoomName.trim(),
        isPrivate: false,
      });
      const created = res.data.room;
      setRooms((prev) => [...prev, created]);
      setActiveRoomId(created.id);
      setNewRoomName('');
      socket?.emit('room:join', { roomId: created.id });
    } catch (err) {
      setRoomError(extractApiError(err));
    }
  };

  const handleSelectRoom = async (room: RoomItem) => {
    setActiveRoomId(room.id);
    setSidebarOpen(false);
    if (!room.isMember) {
      try {
        await apiClient.post(`/rooms/${room.id}/join`);
        setRooms((prev) => prev.map((r) => (r.id === room.id ? { ...r, isMember: true } : r)));
        socket?.emit('room:join', { roomId: room.id });
      } catch (err) {
        setRoomError(extractApiError(err));
      }
    }
  };

  return (
    <div className="app-grid">
      <aside className={sidebarOpen ? 'sidebar open' : 'sidebar'} aria-label="Channels">
        <div className="sidebar-top">
          <div className="user-pill">
            <span className="avatar-dot" style={{ backgroundColor: user.avatarColor }} />
            <strong>{user.username}</strong>
          </div>
          <button type="button" className="btn-ghost" onClick={() => void onLogout()}>
            Exit
          </button>
        </div>

        <PresenceCanvas onlineCount={onlineIds.size} connected={connected} />

        <form className="room-create" onSubmit={handleCreateRoom}>
          <input
            type="text"
            maxLength={64}
            placeholder="New channel name..."
            aria-label="New channel name"
            value={newRoomName}
            onChange={(e) => setNewRoomName(e.target.value)}
          />
          <button type="submit" className="btn-primary" aria-label="Create channel">
            +
          </button>
        </form>

        {roomError && <p className="form-error">{roomError}</p>}

        <nav className="room-list">
          {rooms.map((room) => (
            <button
              key={room.id}
              type="button"
              className={room.id === activeRoomId ? 'room-item active' : 'room-item'}
              onClick={() => void handleSelectRoom(room)}
            >
              <span className="room-name"># {room.name}</span>
              {!room.isMember && <span className="join-tag">Join</span>}
            </button>
          ))}
        </nav>
      </aside>

      <main className="main-stage">
        <ErrorBoundary>
          <ChatWindow>
            <ChatWindow.Header
              room={activeRoom}
              connected={connected}
              socketError={socketError}
              onOpenSidebar={() => setSidebarOpen((v) => !v)}
            />
            <ChatWindow.Feed
              messages={chat.messages}
              currentUser={user}
              loadingHistory={chat.loadingHistory}
              hasMore={chat.hasMore}
              typingNames={chat.typingNames}
              onLoadOlder={() => void chat.loadOlder()}
            />
            <ChatWindow.Composer
              disabled={!activeRoom || !activeRoom.isMember || !connected}
              onSend={chat.sendMessage}
              onTyping={chat.emitTyping}
            />
          </ChatWindow>
        </ErrorBoundary>
      </main>
    </div>
  );
}