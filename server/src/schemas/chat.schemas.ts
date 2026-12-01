import { z } from 'zod';

export const RegisterSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3)
    .max(32)
    .regex(/^[a-zA-Z0-9_]+$/, 'Alphanumeric and underscores only'),
  password: z.string().min(8).max(72),
  avatarColor: z
    .string()
    .regex(/^#[0-9A-Fa-f]{6}$/)
    .optional(),
});

export const LoginSchema = z.object({
  username: z.string().trim().min(1).max(32),
  password: z.string().min(1).max(72),
});

export const CreateRoomSchema = z.object({
  name: z.string().trim().min(2).max(64),
  isPrivate: z.boolean().default(false),
});

export const RoomIdParamSchema = z.object({
  roomId: z.string().uuid(),
});

export const CursorQuerySchema = z.object({
  beforeCreatedAt: z.string().datetime().optional(),
  beforeId: z.string().uuid().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const SendMessageSchema = z.object({
  roomId: z.string().uuid(),
  clientNonce: z.string().uuid(),
  content: z.string().trim().min(1).max(2000),
});

export const TypingSchema = z.object({
  roomId: z.string().uuid(),
  isTyping: z.boolean(),
});

export type RegisterDTO = z.infer<typeof RegisterSchema>;
export type LoginDTO = z.infer<typeof LoginSchema>;
export type CreateRoomDTO = z.infer<typeof CreateRoomSchema>;
export type SendMessageDTO = z.infer<typeof SendMessageSchema>;