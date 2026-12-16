import type { ApiErrorResponse, ChatMessage } from '@core/models/api.models';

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
