# Aria — Chatbot App with API Integration

A cleanly architected, strictly typed **Angular + TypeScript** frontend for the Aria AI Assistant take-home assessment. Built with a 4-layer architecture following SOLID principles, signal-based feature stores, split HTTP interceptors, SSE streaming, and hand-crafted responsive CSS.

## Live Demo & Repository

- **Live URL (Vercel):** _Add your Vercel deployment URL after deploying_
- **Backend Base URL:** `https://mock-api-production-3d66e068.up.railway.app`

---

## Architecture & Design Principles

The codebase is structured into **4 distinct layers** so business logic, transport details, and UI presentation stay decoupled and testable:

1. **Domain Layer (`src/app/core/models/`)**
   - Pure TypeScript `readonly` interfaces and runtime type guards (`isApiErrorResponse`, `isChatMessage`) with zero framework dependencies and zero `any` usage.
2. **Infrastructure Layer (`src/app/core/api/`, `core/http/`, `core/storage/`)**
   - **Dependency Inversion**: `StorageService` wraps `localStorage` behind a typed service so session and chat persistence are swappable and testable.
   - **Single Responsibility Interceptors**:
     - `authTokenInterceptor` — attaches `Authorization: Bearer <token>` on protected requests only.
     - `authErrorInterceptor` — intercepts `401 Unauthorized` on protected requests, clears session state, and redirects to `/login?reason=expired`.
   - **Dedicated SSE Transport (`SseClient`)**: Isolates `fetch()` + `ReadableStream` + SSE framing/parsing and `AbortController` cleanup from `ChatApiService`.
3. **Application / State Layer (Signal Stores)**
   - `AuthStore`, `HomeStore`, `DashboardStore`, and `ChatStore` own loading, error, data, optimistic message updates, streaming token assembly, and retry logic.
   - Components never subscribe directly to `HttpClient` or duplicate error-parsing code.
4. **Presentation Layer (`src/app/shared/ui/` + `src/app/features/`)**
   - Shared reusable primitives (`ErrorAlertComponent`, `EmptyStateComponent`) avoid duplicated alert/empty-state markup across pages.
   - Smart/dumb split in `features/chat/`: `ChatComponent` (container) composes presentational `ChatMessageComponent`, `TypingIndicatorComponent`, and `ChatComposerComponent`.

---

## Features Implemented

### Core Requirements
- **Public Home Page (`/`)**: Loads `/api/public/home` without authentication, showing loading skeletons, error/retry banner, stats, features, announcements, and a **Log in** CTA.
- **Login (`/login`)**: Authenticates via `POST /api/auth/login`, stores the Bearer token, displays expired-session notices, validates on blur/submit with focus routing, and includes a password visibility toggle and demo-credentials helper (`candidate-moshiur` / `password123`).
- **Route Protection & Navigation**: Functional `authGuard` protects `/dashboard` and `/chat` (preserving `returnUrl`), `guestGuard` guards `/login`, and the responsive header provides navigation + **Log out**.
- **Protected Dashboard (`/dashboard`)**: Loads `/api/dashboard` with user profile, stats, and recent activity, plus loading skeletons and retry handling.
- **Chat Window (`/chat`)**: Displays user and bot messages with auto-scroll, typing indicator, error banner with **Retry** (resending without duplicating the user bubble), and `401` session-expiry redirect.

### Bonus Features
- **Word-by-Word SSE Streaming**: Consumes `POST /api/chat/stream` via `SseClient` (`fetch()` + `ReadableStream`), with a **Stream replies** switch in the chat header to test both SSE streaming and standard `POST /api/chat`.
- **Chat History Persistence**: Hydrates immediately from user-scoped `localStorage` cache (`aria_chat_history_<username>`) and syncs with `GET /api/messages`.
- **Empty Input & Loading Guards**: Disables sending while loading or when the input is empty/whitespace.
- **Unit Tests (Vitest)**: 10 passing tests across 5 spec files (`authGuard`, `authTokenInterceptor` + `authErrorInterceptor`, `ChatStore` streaming & retry, `ChatMessageComponent`, and `App` shell).
- **Accessibility**: Semantic landmarks, skip link, unique route `<title>`s, explicit `<label for>` associations, `aria-live` regions, `:focus-visible` outlines, IME-safe `Enter` to send (`Shift+Enter` for newline), and composer focus return.

---

## Local Setup & Commands

**Prerequisites:** Node.js 20+ and npm 10+.

```bash
# Install dependencies
npm install

# Run the development server (http://localhost:4200)
npm start

# Run unit tests once
npx ng test --watch=false

# Build for production
npm run build
```

---

## Deployment (Vercel)

[`vercel.json`](./vercel.json) is configured for Angular's build output (`dist/aria-chatbot/browser`) and SPA fallback rewrites so direct visits or page refreshes on `/dashboard`, `/chat`, and `/login` resolve cleanly.

1. Push this repository to a public GitHub repository.
2. Import the repository in [Vercel](https://vercel.com/new) and click **Deploy**.

---

## Trade-offs & Future Improvements

- **Token Storage in `localStorage`**: Required to persist the mock Bearer token across refreshes without a cookie-issuing backend. In production with a first-party API, `HttpOnly`, `SameSite=Lax` cookies would be preferred to reduce XSS exposure.
- **SSE via `fetch()` instead of `HttpClient`**: Native `EventSource` cannot send `POST` bodies or `Authorization` headers, and Angular's `HttpClient` does not expose a clean `ReadableStream`. `SseClient` encapsulates `fetch()` + `AbortController` and delegates `401` responses to `AuthStore.handleSessionExpired()` so streaming matches `authErrorInterceptor`.
- **Future Enhancements**: Add component integration tests for `LoginComponent` and Playwright E2E tests covering the 5th-message `401` re-authentication flow.
