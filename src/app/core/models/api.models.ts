export interface HomeFeature {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly icon: string;
}

export interface HomeStat {
  readonly label: string;
  readonly value: string;
}

export interface HomeAnnouncement {
  readonly id: string;
  readonly title: string;
  readonly date: string;
}

export interface PublicHomeResponse {
  readonly title: string;
  readonly tagline: string;
  readonly features: readonly HomeFeature[];
  readonly stats: readonly HomeStat[];
  readonly announcements: readonly HomeAnnouncement[];
}

export interface LoginRequest {
  readonly username: string;
  readonly password: string;
}

export interface LoginResponse {
  readonly token: string;
}

export interface DashboardUser {
  readonly username: string;
  readonly displayName: string;
  readonly email: string;
  readonly role: string;
}

export interface DashboardStat {
  readonly label: string;
  readonly value: number | string;
}

export type ActivityType = 'login' | 'chat' | 'settings' | (string & {});

export interface RecentActivityItem {
  readonly id: string;
  readonly type: ActivityType;
  readonly description: string;
  readonly timestamp: string;
}

export interface DashboardResponse {
  readonly user: DashboardUser;
  readonly stats: readonly DashboardStat[];
  readonly recentActivity: readonly RecentActivityItem[];
}

export type MessageRole = 'user' | 'bot';

export type ChatMessageStatus = 'failed' | 'cut';

export interface ChatMessage {
  readonly id: string;
  readonly role: MessageRole;
  readonly content: string;
  readonly timestamp: string;
  readonly status?: ChatMessageStatus;
  readonly errorReason?: string;
  readonly promptText?: string;
  readonly retrying?: boolean;
}

export interface ChatRequest {
  readonly message: string;
}

export interface ChatResponse {
  readonly reply: string;
}

export interface StreamTokenPayload {
  readonly token: string;
}

export interface StreamDonePayload {
  readonly id: string;
}

export type ChatStreamEvent =
  | { readonly type: 'token'; readonly token: string }
  | { readonly type: 'done'; readonly id: string };

export interface ApiErrorResponse {
  readonly status: number;
  readonly error: string;
  readonly message: string;
  readonly timestamp: string;
}

export function isApiErrorResponse(value: unknown): value is ApiErrorResponse {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate['status'] === 'number' &&
    typeof candidate['error'] === 'string' &&
    typeof candidate['message'] === 'string'
  );
}

export function isChatMessage(value: unknown): value is ChatMessage {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate['id'] === 'string' &&
    (candidate['role'] === 'user' || candidate['role'] === 'bot') &&
    typeof candidate['content'] === 'string' &&
    typeof candidate['timestamp'] === 'string'
  );
}
