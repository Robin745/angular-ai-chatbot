import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { isApiErrorResponse } from '@core/models/api.models';

export interface SseRawEvent {
  readonly event: string;
  readonly data: string;
}

export class SseHttpError extends Error {
  constructor(
    readonly status: number,
    message: string
  ) {
    super(message);
    this.name = 'SseHttpError';
  }
}

@Injectable({
  providedIn: 'root',
})
export class SseClient {
  postStream<TBody>(
    url: string,
    body: TBody,
    extraHeaders?: Record<string, string>
  ): Observable<SseRawEvent> {
    return new Observable<SseRawEvent>((subscriber) => {
      const controller = new AbortController();

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        ...extraHeaders,
      };

      const execute = async (): Promise<void> => {
        try {
          const response = await fetch(url, {
            method: 'POST',
            headers,
            body: JSON.stringify(body),
            signal: controller.signal,
          });

          if (!response.ok) {
            const message = await this.extractFetchError(response);
            subscriber.error(new SseHttpError(response.status, message));
            return;
          }

          if (!response.body) {
            subscriber.error(new Error('Streaming response body is unavailable.'));
            return;
          }

          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';

          while (true) {
            const { value, done } = await reader.read();
            if (done) {
              break;
            }

            buffer += decoder.decode(value, { stream: true });
            const blocks = buffer.split(/\r?\n\r?\n/);
            buffer = blocks.pop() ?? '';

            for (const block of blocks) {
              const parsed = this.parseBlock(block);
              if (parsed) {
                subscriber.next(parsed);
              }
            }
          }

          if (buffer.trim().length > 0) {
            const trailing = this.parseBlock(buffer);
            if (trailing) {
              subscriber.next(trailing);
            }
          }

          subscriber.complete();
        } catch (err: unknown) {
          if (err instanceof DOMException && err.name === 'AbortError') {
            subscriber.complete();
            return;
          }
          subscriber.error(err);
        }
      };

      void execute();

      return () => {
        controller.abort();
      };
    });
  }

  private parseBlock(block: string): SseRawEvent | null {
    const lines = block.split(/\r?\n/);
    let event = 'message';
    const dataLines: string[] = [];

    for (const line of lines) {
      if (line.startsWith('event:')) {
        event = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trim());
      }
    }

    if (dataLines.length === 0) {
      return null;
    }

    return { event, data: dataLines.join('\n') };
  }

  private async extractFetchError(response: Response): Promise<string> {
    try {
      const payload: unknown = await response.json();
      if (isApiErrorResponse(payload) && payload.message.trim().length > 0) {
        return payload.message;
      }
    } catch {
      // Fallback below
    }
    return `Request failed with status ${response.status}. Please retry.`;
  }
}
