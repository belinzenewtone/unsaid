export type AccountStatus = 'active' | 'suspended' | 'deleted' | 'pending';
export type AuthProvider = 'email' | 'magic_link' | 'google' | 'apple' | 'passkey';

export interface PublicAccount {
  id: string;
  status: AccountStatus;
  createdAt: string;
}

export interface AnonymousIdentity {
  id: string;
  displayName: string;
  avatarSeed: string;
  isTemporary: boolean;
}

export type ModerationStatus = 'safe' | 'pending' | 'hidden' | 'removed';
export type Visibility = 'public' | 'rooms' | 'private';
export type ConversationType = 'match' | 'ephemeral' | 'support';
export type ConversationStatus = 'pending' | 'active' | 'ended' | 'expired';
export type ReportTargetType = 'post' | 'reply' | 'message' | 'identity';
export type ReportStatus = 'open' | 'reviewing' | 'resolved' | 'dismissed';
export type MatchingStatus = 'queued' | 'searching' | 'matched' | 'expired' | 'cancelled';
