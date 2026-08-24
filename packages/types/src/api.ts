export interface ApiError {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export interface PaginatedResponse<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  account: PublicAccount;
  identity: AnonymousIdentity;
}

export interface PostDto {
  id: string;
  identity: AnonymousIdentity;
  content: string;
  emotion: string;
  roomId: string | null;
  visibility: string;
  moderationStatus: string;
  createdAt: string;
  editedAt: string | null;
  reactionCounts: Record<string, number>;
  replyCount: number;
  viewerReactions: string[];
}

export interface ReplyDto {
  id: string;
  postId: string;
  identity: AnonymousIdentity;
  content: string;
  createdAt: string;
  moderationStatus: string;
}

export interface RoomDto {
  id: string;
  slug: string;
  name: string;
  emoji: string;
  description: string;
  postCount: number;
}

export interface MatchDto {
  id: string;
  status: string;
  emotion: string;
  partner: AnonymousIdentity;
  conversationId: string;
  createdAt: string;
  expiresAt: string;
}

export interface MessageDto {
  id: string;
  conversationId: string;
  senderIdentityId: string;
  content: string;
  createdAt: string;
  status: 'sending' | 'sent' | 'delivered' | 'read';
}

export interface JournalEntryDto {
  id: string;
  content: string;
  emotion: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface NotificationDto {
  id: string;
  type: string;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
}
