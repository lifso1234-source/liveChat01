import { useState, useEffect, useCallback, useRef } from 'react';
import type { Socket } from 'socket.io-client';
import { apiClient, extractApiError } from '../api/axios';
import type { ChatMessage, SafeUser, TypingEvent } from '../types/chat.types';

export function useRoomChat(roomId: string | null, socket: Socket | null, currentUser: SafeUser) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [typingUsers, setTypingUsers] = useState<Record<string, string>>({});
  const typingTimers = useRef<Record<string, number>>({});

  useEffect(() => {
    if (!roomId) {
      setMessages([]);
      setHasMore(false);
      return;
    }

    const controller = new AbortController();
    setLoadingHistory(true);
    setError(null);
    setTypingUsers({});

    apiClient
      .get<{ messages: ChatMessage[] }>(`/rooms/${roomId}/messages`, {
        params: { limit: 50 },
        signal: controller.signal,
      })
      .then((res) => {
        setMessages(res.data.messages);
        setHasMore(res.data.messages.length === 50);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(extractApiError(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoadingHistory(false);
      });

    return () => controller.abort();
  }, [roomId]);

  const loadOlder = useCallback(async () => {
    if (!roomId || loadingHistory || !hasMore || messages.length === 0) return;
    const oldest = messages[0];
    setLoadingHistory(true);
    try {
      const res = await apiClient.get<{ messages: ChatMessage[] }>(`/rooms/${roomId}/messages`, {
        params: {
          limit: 50,
          beforeCreatedAt: oldest.createdAt,
          beforeId: oldest.id,
        },
      });
      setMessages((prev) => [...res.data.messages, ...prev]);
      setHasMore(res.data.messages.length === 50);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoadingHistory(false);
    }
  }, [roomId, loadingHistory, hasMore, messages]);

  useEffect(() => {
    if (!socket || !roomId) return;

    const handleNewMessage = (incoming: ChatMessage) => {
      if (incoming.roomId !== roomId) return;
      setMessages((prev) => {
        const existingIdx = prev.findIndex((m) => m.clientNonce === incoming.clientNonce);
        if (existingIdx !== -1) {
          const updated = [...prev];
          updated[existingIdx] = { ...incoming, pending: false };
          return updated;
        }
        return [...prev, incoming];
      });
    };

    const handleTyping = (evt: TypingEvent) => {
      if (evt.roomId !== roomId || evt.userId === currentUser.id) return;
      if (typingTimers.current[evt.userId]) {
        window.clearTimeout(typingTimers.current[evt.userId]);
      }
      if (!evt.isTyping) {
        setTypingUsers((prev) => {
          const copy = { ...prev };
          delete copy[evt.userId];
          return copy;
        });
        return;
      }
      setTypingUsers((prev) => ({ ...prev, [evt.userId]: evt.username }));
      typingTimers.current[evt.userId] = window.setTimeout(() => {
        setTypingUsers((prev) => {
          const copy = { ...prev };
          delete copy[evt.userId];
          return copy;
        });
      }, 3000);
    };

    socket.on('message:new', handleNewMessage);
    socket.on('typing:update', handleTyping);

    return () => {
      socket.off('message:new', handleNewMessage);
      socket.off('typing:update', handleTyping);
    };
  }, [socket, roomId, currentUser.id]);

  const sendMessage = useCallback(
    (content: string) => {
      if (!socket || !roomId) return;
      const trimmed = content.trim();
      if (!trimmed) return;

      const clientNonce = crypto.randomUUID();
      const optimistic: ChatMessage = {
        id: clientNonce,
        roomId,
        senderId: currentUser.id,
        senderUsername: currentUser.username,
        senderAvatarColor: currentUser.avatarColor,
        clientNonce,
        content: trimmed,
        createdAt: new Date().toISOString(),
        pending: true,
      };

      setMessages((prev) => [...prev, optimistic]);

      socket.emit(
        'message:send',
        { roomId, clientNonce, content: trimmed },
        (ack: { ok: boolean; error?: string }) => {
          if (!ack?.ok) {
            setError(ack?.error || 'Failed to deliver message');
            setMessages((prev) => prev.filter((m) => m.clientNonce !== clientNonce));
          }
        },
      );
    },
    [socket, roomId, currentUser],
  );

  const emitTyping = useCallback(
    (isTyping: boolean) => {
      if (!socket || !roomId) return;
      socket.emit('typing:update', { roomId, isTyping });
    },
    [socket, roomId],
  );

  return {
    messages,
    loadingHistory,
    hasMore,
    error,
    typingNames: Object.values(typingUsers),
    loadOlder,
    sendMessage,
    emitTyping,
  };
}
