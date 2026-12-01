export interface SafeUser {
  id: string;
  username: string;
  avatarColor: string;
}

export interface RoomItem {
  id: string;
  name: string;
  isPrivate: boolean;
  createdById: string;
  createdAt: string;
  isMember: boolean;
}

export interface ChatMessage {
  id: string;
  roomId: string;
  senderId: string;
  senderUsername: string;
  senderAvatarColor: string;
  clientNonce: string;
  content: string;
  createdAt: string;
  pending?: boolean;
}

export interface TypingEvent {
  roomId: string;
  userId: string;
  username: string;
  isTyping: boolean;
}