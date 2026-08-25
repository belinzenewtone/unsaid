from datetime import datetime
from typing import Annotated, Any, Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, EmailStr, Field

from app.models import (
    AccountStatus,
    ConversationStatus,
    MatchingStatus,
    ModerationStatus,
)


class ApiError(BaseModel):
    code: str
    message: str
    details: dict[str, Any] | None = None


class PublicAccount(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    status: AccountStatus
    createdAt: datetime = Field(alias='created_at')

    @classmethod
    def from_account(cls, account) -> 'PublicAccount':
        return cls(id=account.id, status=account.status, created_at=account.created_at)


class AnonymousIdentityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    displayName: str
    avatarSeed: str
    isTemporary: bool

    @classmethod
    def from_identity(cls, identity) -> 'AnonymousIdentityOut':
        return cls(
            id=identity.id,
            displayName=identity.display_name,
            avatarSeed=identity.avatar_seed,
            isTemporary=identity.is_temporary,
        )


class AuthResponse(BaseModel):
    accessToken: str
    refreshToken: str
    account: PublicAccount
    identity: AnonymousIdentityOut


class RefreshResponse(BaseModel):
    accessToken: str
    refreshToken: str


class SignupRequest(BaseModel):
    email: EmailStr
    password: Annotated[str, Field(min_length=10, max_length=200)]
    acceptTerms: Literal[True]


class LoginRequest(BaseModel):
    email: EmailStr
    password: Annotated[str, Field(min_length=1)]


class MagicLinkRequest(BaseModel):
    email: EmailStr


class MagicLinkConsume(BaseModel):
    token: str


class RoomOut(BaseModel):
    id: UUID
    slug: str
    name: str
    emoji: str
    description: str
    postCount: int = 0


class CreatePostRequest(BaseModel):
    content: Annotated[str, Field(min_length=1, max_length=2000)]
    emotion: str
    roomId: UUID | None = None
    visibility: Literal['public', 'rooms'] = 'public'
    intent: Literal['support', 'vent', 'perspective'] | None = None


class UpdatePostRequest(BaseModel):
    content: Annotated[str, Field(min_length=1, max_length=2000)] | None = None
    emotion: str | None = None
    roomId: UUID | None = None
    visibility: Literal['public', 'rooms'] | None = None


class PostOut(BaseModel):
    id: UUID
    identity: AnonymousIdentityOut
    content: str
    emotion: str
    roomId: UUID | None
    visibility: str
    moderationStatus: str
    createdAt: datetime
    editedAt: datetime | None
    reactionCounts: dict[str, int]
    replyCount: int
    viewerReactions: list[str]


class ReplyCreate(BaseModel):
    content: Annotated[str, Field(min_length=1, max_length=1000)]


class ReplyOut(BaseModel):
    id: UUID
    postId: UUID
    identity: AnonymousIdentityOut
    content: str
    createdAt: datetime
    moderationStatus: str


class ReactionRequest(BaseModel):
    reactionType: Literal['hear_you', 'not_alone', 'sending_strength', 'felt_this_too', 'gave_hope']


class ReactionResponse(BaseModel):
    reactionCounts: dict[str, int]


class ReportRequest(BaseModel):
    targetType: Literal['post', 'reply', 'message', 'identity']
    targetId: UUID
    reason: Literal['spam', 'harassment', 'hate', 'self_harm', 'sexual_content', 'doxxing', 'threats', 'other']
    details: Annotated[str, Field(max_length=500)] | None = None


class BlockRequest(BaseModel):
    identityId: UUID


class MatchRequestBody(BaseModel):
    emotion: str
    conversationPreference: Literal['listen', 'talk', 'either'] = 'either'
    language: Annotated[str, Field(min_length=2, max_length=8)] = 'en'
    timezoneBucket: str | None = None


class MatchOut(BaseModel):
    id: UUID
    status: MatchingStatus
    emotion: str
    partner: AnonymousIdentityOut
    conversationId: UUID
    createdAt: datetime
    expiresAt: datetime


class MatchStatusOut(BaseModel):
    status: Literal['idle', 'queued', 'matched']
    match: MatchOut | None = None


class MessageOut(BaseModel):
    id: UUID
    conversationId: UUID
    senderIdentityId: UUID
    content: str
    createdAt: datetime
    status: Literal['sending', 'sent', 'delivered', 'read'] = 'sent'


class SendMessageRequest(BaseModel):
    content: Annotated[str, Field(min_length=1, max_length=2000)]


class ConversationOut(BaseModel):
    id: UUID
    type: str
    status: ConversationStatus
    partner: AnonymousIdentityOut
    lastMessage: str | None
    updatedAt: datetime
    expiresAt: datetime | None


class ConversationDetail(BaseModel):
    id: UUID
    partner: AnonymousIdentityOut
    messages: list[MessageOut]
    status: ConversationStatus
    expiresAt: datetime | None


class JournalCreate(BaseModel):
    content: Annotated[str, Field(min_length=1, max_length=10000)]
    emotion: str | None = None


class JournalUpdate(BaseModel):
    content: Annotated[str, Field(min_length=1, max_length=10000)] | None = None
    emotion: str | None = None


class JournalOut(BaseModel):
    id: UUID
    content: str
    emotion: str | None
    createdAt: datetime
    updatedAt: datetime | None


class JournalInsights(BaseModel):
    dominantEmotion: str | None
    entriesThisWeek: int
    suggestion: str | None


class JournalReflect(BaseModel):
    reflection: str


class NotificationOut(BaseModel):
    id: UUID
    type: str
    title: str
    body: str
    read: bool
    createdAt: datetime


class AnalyticsEventIn(BaseModel):
    event: str
    properties: dict[str, Any] | None = None


class PaginatedMeta(BaseModel):
    nextCursor: str | None
    hasMore: bool


class AdminOverview(BaseModel):
    openReports: int
    queueDepth: int
    highRiskItems: int
    activeUsers24h: int
    newPosts24h: int
    matchSuccessRate: float


class AdminReportItem(BaseModel):
    id: UUID
    targetType: str
    targetId: UUID
    reason: str
    status: str
    riskScore: int
    createdAt: datetime
    snippet: str


class AdminResolveRequest(BaseModel):
    action: Literal['approve', 'remove', 'warn', 'restrict', 'suspend', 'ban', 'escalate', 'reverse']
    note: str | None = None


class AdminUserItem(BaseModel):
    id: UUID
    identity: AnonymousIdentityOut
    status: AccountStatus
    createdAt: datetime
    postCount: int
    reportCount: int


class AdminSuspendRequest(BaseModel):
    reason: Annotated[str, Field(min_length=1, max_length=500)]


class PaginatedResponse(BaseModel):
    items: list[Any]
    nextCursor: str | None
    hasMore: bool
