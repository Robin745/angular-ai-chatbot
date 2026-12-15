import { HttpErrorResponse } from '@angular/common/http';
import { isApiErrorResponse } from '../models/api.models';

export function extractErrorMessage(
  err: unknown,
  fallback = 'Something went wrong. Please try again.'
): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'Unable to reach the server. Please check your connection and try again.';
    }
    if (isApiErrorResponse(err.error) && err.error.message.trim().length > 0) {
      return err.error.message;
    }
    if (typeof err.error === 'string' && err.error.trim().length > 0) {
      return err.error;
    }
    if (err.status >= 500) {
      return 'The server encountered an unexpected error. Please retry.';
    }
    if (err.message) {
      return err.message;
    }
  }

  if (isApiErrorResponse(err) && err.message.trim().length > 0) {
    return err.message;
  }

  if (err instanceof Error && err.message.trim().length > 0) {
    return err.message;
  }

  return fallback;
}
