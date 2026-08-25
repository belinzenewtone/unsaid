import type {
  AnonymousIdentity,
  AuthResponse,
  ConversationType,
  JournalEntryDto,
  MatchDto,
  MessageDto,
  NotificationDto,
  PaginatedResponse,
  PostDto,
  PublicAccount,
  ReplyDto,
  RoomDto,
} from '@unsaid/types/api';
import type { ApiError } from '@unsaid/types/api';
import type {
  BlockInput,
  CreatePostInput,
  CreateReplyInput,
  JournalEntryInput,
  LoginInput,
  MagicLinkRequestInput,
  MatchRequestInput,
  ReactionType,
  ReportInput,
  SendMessageInput,
  SignupInput,
  UpdateJournalEntryInput,
  UpdatePostInput,
} from '@unsaid/validation';

export interface ApiClientOptions {
  baseUrl: string;
  getAccessToken?: () => string | null;
  getRefreshToken?: () => string | null;
  onUnauthorized?: () => Promise<void> | void;
  fetchImpl?: typeof fetch;
}

export class ApiClientError extends Error {
  readonly status: number;
  readonly code: string;
  readonly details?: Record<string, unknown>;
  constructor(status: number, body: ApiError) {
    super(body.message);
    this.name = 'ApiClientError';
    this.status = status;
    this.code = body.code;
    this.details = body.details;
  }
}

export class ApiClient {
  private readonly baseUrl: string;
  private readonly getAccessToken?: () => string | null;
  private readonly getRefreshToken?: () => string | null;
  private readonly onUnauthorized?: () => Promise<void> | void;
  private readonly fetchImpl: typeof fetch;

  constructor(opts: ApiClientOptions) {
    this.baseUrl = opts.baseUrl.replace(/\/$/, '');
    this.getAccessToken = opts.getAccessToken;
    this.getRefreshToken = opts.getRefreshToken;
    this.onUnauthorized = opts.onUnauthorized;
    // Bind fetch to window to avoid "Illegal invocation" in some browsers.
    this.fetchImpl = opts.fetchImpl ?? ((...args) => fetch(...args));
  }

  private async request<T>(
    method: string,
    path: string,
    body?: unknown,
    init?: RequestInit,
    _isRetry = false,
  ): Promise<T> {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...(init?.headers as Record<string, string> | undefined),
    };
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const token = this.getAccessToken?.();
    if (token) headers.Authorization = `Bearer ${token}`;

    const res = await this.fetchImpl(`${this.baseUrl}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      credentials: 'include',
      ...init,
    });

    if (res.status === 204) return undefined as T;

    const contentType = res.headers.get('content-type') ?? '';
    const isJson = contentType.includes('application/json');
    const payload: unknown = isJson ? await res.json() : await res.text();

    if (!res.ok) {
      if (res.status === 401 && !_isRetry && this.onUnauthorized) {
        // Run the refresh/re-auth callback (it should persist new tokens).
        await this.onUnauthorized();
        // Retry the original request once — the callback will have updated
        // the access token so getAccessToken() now returns the fresh value.
        return this.request<T>(method, path, body, init, true);
      }
      const errBody = isJson
        ? (payload as ApiError)
        : { code: 'unknown', message: String(payload) };
      throw new ApiClientError(res.status, errBody);
    }

    return payload as T;
  }

  // --- Auth ---
  signup(input: SignupInput): Promise<AuthResponse> {
    return this.request('POST', '/v1/auth/signup', input);
  }
  login(input: LoginInput): Promise<AuthResponse> {
    return this.request('POST', '/v1/auth/login', input);
  }
  requestMagicLink(input: MagicLinkRequestInput): Promise<{ sent: true }> {
    return this.request('POST', '/v1/auth/magic-link', input);
  }
  consumeMagicLink(token: string): Promise<AuthResponse> {
    return this.request('POST', '/v1/auth/magic-link/consume', { token });
  }
  refresh(refreshToken: string): Promise<{ accessToken: string; refreshToken: string }> {
    return this.request('POST', '/v1/auth/refresh', { refreshToken });
  }
  logout(): Promise<void> {
    return this.request('POST', '/v1/auth/logout');
  }
  me(): Promise<{ account: PublicAccount; identity: AnonymousIdentity }> {
    return this.request('GET', '/v1/auth/me');
  }
  deleteAccount(): Promise<void> {
    return this.request('DELETE', '/v1/auth/me');
  }

  // --- Rooms ---
  listRooms(): Promise<RoomDto[]> {
    return this.request('GET', '/v1/rooms');
  }

  // --- Posts ---
  listPosts(params: {
    cursor?: string;
    roomId?: string;
    emotion?: string;
    feed?: 'latest' | 'supported' | 'personal';
    limit?: number;
  } = {}): Promise<PaginatedResponse<PostDto>> {
    const qs = new URLSearchParams();
    if (params.cursor) qs.set('cursor', params.cursor);
    if (params.roomId) qs.set('roomId', params.roomId);
    if (params.emotion) qs.set('emotion', params.emotion);
    if (params.feed) qs.set('feed', params.feed);
    if (params.limit) qs.set('limit', String(params.limit));
    return this.request('GET', `/v1/posts?${qs.toString()}`);
  }
  getPost(id: string): Promise<PostDto> {
    return this.request('GET', `/v1/posts/${id}`);
  }
  createPost(input: CreatePostInput): Promise<PostDto> {
    return this.request('POST', '/v1/posts', input);
  }
  updatePost(id: string, input: UpdatePostInput): Promise<PostDto> {
    return this.request('PATCH', `/v1/posts/${id}`, input);
  }
  deletePost(id: string): Promise<void> {
    return this.request('DELETE', `/v1/posts/${id}`);
  }
  hidePost(id: string): Promise<void> {
    return this.request('POST', `/v1/posts/${id}/hide`);
  }
  listReplies(postId: string): Promise<ReplyDto[]> {
    return this.request('GET', `/v1/posts/${postId}/replies`);
  }
  createReply(postId: string, input: CreateReplyInput): Promise<ReplyDto> {
    return this.request('POST', `/v1/posts/${postId}/replies`, input);
  }
  toggleReaction(postId: string, reactionType: ReactionType): Promise<{ reactionCounts: Record<string, number> }> {
    return this.request('POST', `/v1/posts/${postId}/reactions`, { reactionType });
  }

  // --- Reports / blocks ---
  report(input: ReportInput): Promise<{ id: string }> {
    return this.request('POST', '/v1/reports', input);
  }
  block(input: BlockInput): Promise<void> {
    return this.request('POST', '/v1/blocks', input);
  }
  unblock(identityId: string): Promise<void> {
    return this.request('DELETE', `/v1/blocks/${identityId}`);
  }
  listBlocks(): Promise<AnonymousIdentity[]> {
    return this.request('GET', '/v1/blocks');
  }

  // --- Matching ---
  requestMatch(input: MatchRequestInput): Promise<MatchDto> {
    return this.request('POST', '/v1/matching/request', input);
  }
  cancelMatch(): Promise<void> {
    return this.request('POST', '/v1/matching/cancel');
  }
  matchStatus(): Promise<{ status: 'idle' | 'queued' | 'matched'; match: MatchDto | null }> {
    return this.request('GET', '/v1/matching/status');
  }

  // --- Conversations ---
  listConversations(): Promise<
    Array<{ id: string; type: ConversationType; status: string; partner: AnonymousIdentity; lastMessage: string | null; updatedAt: string; expiresAt: string | null }>
  > {
    return this.request('GET', '/v1/conversations');
  }
  getConversation(id: string): Promise<{ id: string; partner: AnonymousIdentity; messages: MessageDto[]; status: string; expiresAt: string | null }> {
    return this.request('GET', `/v1/conversations/${id}`);
  }
  sendMessage(conversationId: string, input: SendMessageInput): Promise<MessageDto> {
    return this.request('POST', `/v1/conversations/${conversationId}/messages`, input);
  }
  leaveConversation(conversationId: string): Promise<void> {
    return this.request('POST', `/v1/conversations/${conversationId}/leave`);
  }
  endConversation(conversationId: string): Promise<void> {
    return this.request('POST', `/v1/conversations/${conversationId}/end`);
  }

  // --- Journal ---
  listJournal(): Promise<JournalEntryDto[]> {
    return this.request('GET', '/v1/journal');
  }
  createJournalEntry(input: JournalEntryInput): Promise<JournalEntryDto> {
    return this.request('POST', '/v1/journal', input);
  }
  updateJournalEntry(id: string, input: UpdateJournalEntryInput): Promise<JournalEntryDto> {
    return this.request('PATCH', `/v1/journal/${id}`, input);
  }
  deleteJournalEntry(id: string): Promise<void> {
    return this.request('DELETE', `/v1/journal/${id}`);
  }
  journalInsights(): Promise<{ dominantEmotion: string | null; entriesThisWeek: number; suggestion: string | null }> {
    return this.request('GET', '/v1/journal/insights');
  }
  journalReflect(): Promise<{ reflection: string }> {
    return this.request('POST', '/v1/journal/reflect');
  }

  // --- Notifications ---
  listNotifications(): Promise<NotificationDto[]> {
    return this.request('GET', '/v1/notifications');
  }
  markNotificationRead(id: string): Promise<void> {
    return this.request('POST', `/v1/notifications/${id}/read`);
  }

  // --- Analytics ---
  track(event: string, properties?: Record<string, unknown>): Promise<void> {
    return this.request('POST', '/v1/analytics/events', { event, properties });
  }

  // --- Admin ---
  adminOverview(): Promise<{
    openReports: number;
    queueDepth: number;
    highRiskItems: number;
    activeUsers24h: number;
    newPosts24h: number;
    matchSuccessRate: number;
  }> {
    return this.request('GET', '/admin/overview');
  }
  adminListReports(params: { status?: string; cursor?: string } = {}): Promise<PaginatedResponse<{
    id: string;
    targetType: string;
    targetId: string;
    reason: string;
    status: string;
    riskScore: number;
    createdAt: string;
    snippet: string;
  }>> {
    const qs = new URLSearchParams();
    if (params.status) qs.set('status', params.status);
    if (params.cursor) qs.set('cursor', params.cursor);
    return this.request('GET', `/admin/reports?${qs.toString()}`);
  }
  adminResolveReport(id: string, action: 'approve' | 'remove' | 'warn' | 'restrict' | 'suspend' | 'ban' | 'escalate' | 'reverse', note?: string): Promise<void> {
    return this.request('POST', `/admin/reports/${id}/resolve`, { action, note });
  }
  adminListUsers(params: { cursor?: string; q?: string } = {}): Promise<PaginatedResponse<{ id: string; identity: AnonymousIdentity; status: string; createdAt: string; postCount: number; reportCount: number }>> {
    const qs = new URLSearchParams();
    if (params.cursor) qs.set('cursor', params.cursor);
    if (params.q) qs.set('q', params.q);
    return this.request('GET', `/admin/users?${qs.toString()}`);
  }
  adminSuspendUser(id: string, reason: string): Promise<void> {
    return this.request('POST', `/admin/users/${id}/suspend`, { reason });
  }
}
