import React, { useState, useRef, useEffect } from 'react';
import type { ChatMessage, RoomItem, SafeUser } from '../../types/chat.types';

interface ChatWindowProps {
  children: React.ReactNode;
}

export function ChatWindow({ children }: ChatWindowProps) {
  return <section className="chat-window">{children}</section>;
}

ChatWindow.Header = function Header({
  room,
  connected,
  socketError,
  onOpenSidebar,
}: {
  room: RoomItem | null;
  connected: boolean;
  socketError: string | null;
  onOpenSidebar: () => void;
}) {
  return (
    <header className="chat-header">
      <div className="chat-header-left">
        <button
          type="button"
          className="btn-icon mobile-only"
          aria-label="Open rooms menu"
          onClick={onOpenSidebar}
        >
          ☰
        </button>
        <div>
          <h2>{room ? `# ${room.name}` : 'Select a room'}</h2>
          <span className="text-muted mono">
            {room ? (room.isPrivate ? 'Private channel' : 'Public channel') : 'No channel active'}
          </span>
        </div>
      </div>
      <span className={connected ? 'status-badge online' : 'status-badge offline'}>
        {connected ? 'Socket Connected' : `Offline${socketError ? `: ${socketError}` : ''}`}
      </span>
    </header>
  );
};

ChatWindow.Feed = function Feed({
  messages,
  currentUser,
  loadingHistory,
  hasMore,
  typingNames,
  onLoadOlder,
}: {
  messages: ChatMessage[];
  currentUser: SafeUser;
  loadingHistory: boolean;
  hasMore: boolean;
  typingNames: string[];
  onLoadOlder: () => void;
}) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length]);

  return (
    <div className="chat-feed" role="log" aria-live="polite">
      {hasMore && (
        <button type="button" className="btn-ghost load-more" disabled={loadingHistory} onClick={onLoadOlder}>
          {loadingHistory ? 'Loading history...' : 'Load earlier messages'}
        </button>
      )}

      {!loadingHistory && messages.length === 0 && (
        <div className="empty-state">
          <p>No messages in this channel yet. Start the conversation below.</p>
        </div>
      )}

      {messages.map((msg) => {
        const isOwn = msg.senderId === currentUser.id;
        return (
          <article
            key={msg.clientNonce}
            className={isOwn ? 'message-row own' : 'message-row'}
            style={{ opacity: msg.pending ? 0.65 : 1 }}
          >
            <div
              className="avatar-badge"
              style={{ backgroundColor: msg.senderAvatarColor }}
              aria-hidden="true"
            >
              {msg.senderUsername.slice(0, 2).toUpperCase()}
            </div>
            <div className="message-bubble">
              <div className="message-meta">
                <strong>{msg.senderUsername}</strong>
                <time className="mono">
                  {new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </time>
              </div>
              <p className="message-text">{msg.content}</p>
            </div>
          </article>
        );
      })}

      {typingNames.length > 0 && (
        <p className="typing-indicator">
          {typingNames.join(', ')} {typingNames.length === 1 ? 'is' : 'are'} typing...
        </p>
      )}
      <div ref={bottomRef} />
    </div>
  );
};

ChatWindow.Composer = function Composer({
  disabled,
  onSend,
  onTyping,
}: {
  disabled: boolean;
  onSend: (text: string) => void;
  onTyping: (isTyping: boolean) => void;
}) {
  const [text, setText] = useState('');
  const typingTimeout = useRef<number | null>(null);

  const handleChange = (val: string) => {
    setText(val);
    onTyping(val.trim().length > 0);
    if (typingTimeout.current) window.clearTimeout(typingTimeout.current);
    typingTimeout.current = window.setTimeout(() => onTyping(false), 1800);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim() || disabled) return;
    onSend(text);
    setText('');
    onTyping(false);
  };

  return (
    <form className="chat-composer" onSubmit={handleSubmit}>
      <input
        type="text"
        maxLength={2000}
        disabled={disabled}
        placeholder={disabled ? 'Join channel to send messages...' : 'Write a message...'}
        aria-label="Message content"
        value={text}
        onChange={(e) => handleChange(e.target.value)}
      />
      <button type="submit" className="btn-primary" disabled={disabled || !text.trim()}>
        Send
      </button>
    </form>
  );
};