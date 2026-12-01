import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { RoomMember } from './RoomMember.entity';
import { Message } from './Message.entity';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 32, unique: true })
  username!: string;

  @Column({ name: 'password_hash', type: 'text', select: false })
  passwordHash!: string;

  @Column({ name: 'avatar_color', type: 'varchar', length: 7, default: '#3B82F6' })
  avatarColor!: string;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  @OneToMany(() => RoomMember, (member) => member.user)
  memberships!: RoomMember[];

  @OneToMany(() => Message, (message) => message.sender)
  messages!: Message[];
}