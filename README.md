# Aria — Chatbot App with API Integration

A cleanly architected, strictly typed **Angular + TypeScript** frontend for the Aria AI Assistant take-home assessment. Built with SOLID principles, Signals + `OnPush` change detection, split HTTP interceptors, a decoupled SSE transport, hand-crafted responsive CSS (petrol teal & warm yellow, light and dark themes), and comprehensive Vitest unit tests.

## Live Demo & Repository

- **Live URL (Vercel):** https://aria-chatbot-zeta.vercel.app
- **Repository (GitHub):** https://github.com/Robin745/angular-ai-chatbot
- **Backend Base URL:** `https://mock-api-production-3d66e068.up.railway.app`

---

## Architecture & Design Principles

The codebase uses clean path aliases (`@core/*`, `@shared/*`, `@features/*`, `@env/*`), `ChangeDetectionStrategy.OnPush` on every component, and a pragmatic 4-layer architecture without unnecessary boilerplate:

1. **Domain & Config Layer (`src/app/core/models/`, `core/config/`, `src/environments/`)**
   - Pure TypeScript `readonly` interfaces and types in `api.models.ts` with `strict: true` and zero `any` usage (runtime type guards `isApiErrorResponse` and `isChatMessage` are separated into `core/utils/utils.ts` using `import type`).
   - Standard Angular environment files (`environment.ts` / `environment.development.ts` with `fileReplacements`) wired into the `API_BASE_URL` `InjectionToken`.
   - Centralized `ApiEndpoint` static constants (`ApiEndpoint.PUBLIC_HOME`, `ApiEndpoint.LOGIN`, `ApiEndpoint.DASHBOARD`, `ApiEndpoint.MESSAGES`, `ApiEndpoint.CHAT`, `ApiEndpoint.CHAT_STREAM`).
2. **Infrastructure Layer (`src/app/core/http/`, `core/storage/`, `core/utils/`)**
   - **Shared `HttpService`**: Single typed HTTP facade (`get`, `post`, `put`, `patch`, `delete`, `postStream`) used across the app — zero duplicated per-feature API wrappers.
   - **Single Responsibility Interceptors**:
     - `authTokenInterceptor` — attaches `Authorization: Bearer <token>` on protected requests only.
     - `authErrorInterceptor` — intercepts `401 Unauthorized` on protected requests, clears session state, preserves `lastUsername`, and redirects to `/login?reason=expired`.
   - **Decoupled `SseClient`**: Pure `fetch()` + `ReadableStream` + `AbortController` SSE parser with zero auth/router coupling; throws typed `SseHttpError(status, message)`.
   - **`StorageService` & Utilities**: Typed `localStorage` abstraction (`storage.service.ts`), API error extraction (`error.util.ts`), date/time formatting (`time.util.ts`), and runtime type guards (`utils.ts`).
3. **State Layer (3-Tier Signal Strategy)**
   - **Read-only pages (`createAsyncResource()`)**: Functional signal primitive (`loading`, `error`, `data`, `load`) with automatic in-flight request cancellation and `DestroyRef` cleanup — used directly in Home and Dashboard with no redundant store wrappers.
   - **Global app state**: Root-scoped `AuthStore` (with expired-session `lastUsername` continuity and `sanitizeReturnUrl` open-redirect protection) and `ThemeStore`.
   - **Complex feature state (`ChatStore`)**: Feature-scoped store managing optimistic user bubbles, unified streaming/standard reply pipelines, inline `'failed'` & `'cut'` retries, in-flight request cancellation, and user-scoped history caching.
4. **Presentation Layer (`src/app/shared/ui/` + `src/app/features/`)**
   - Shared UI primitives: `AriaWordmarkComponent`, `AriaIconComponent`, `DawnArtComponent` (separate responsive SVGs for desktop/tablet/mobile), `ErrorAlertComponent`, and `ThemeToggleComponent`.
   - **Parent Layout Routing (`AppLayoutComponent`)**: Keeps `DashboardComponent` mounted (zero redundant `/api/dashboard` calls) while lazily loading `ChatComponent` into a docked drawer on desktop/tablet and a full-screen overlay on mobile.
   - Smart/dumb split in `features/chat/`: `ChatComponent` composes presentational `ChatMessageComponent`, `TypingIndicatorComponent`, and `ChatComposerComponent`, each organized in its own subfolder under `features/chat/components/`.

---

## Features Implemented

### Core Requirements

- **Public Home Page (`/`)**: Loads `ApiEndpoint.PUBLIC_HOME` without authentication, showing a left-aligned petrol-teal hero with responsive `DawnArtComponent` SVG artwork, `.sk` shimmer skeletons, error/retry banner, stats, features, announcements, and a **Log in** CTA.
- **Login (`/login`)**: Authenticates via `ApiEndpoint.LOGIN`, persists the Bearer token, adapts between a 50/50 desktop split layout (with warm yellow tagline panel) and a teal-header card on tablet/mobile, pre-fills username on expired-session redirects, displays Caps Lock warnings, and includes a password visibility toggle and demo-credentials helper (`candidate-moshiur` / `password123`).
- **Route Protection & Navigation**: Functional `authGuard` protects the authenticated parent layout (`/dashboard` and `/chat`), `guestGuard` guards `/login`, and the header provides Home logo navigation (`/`), Dashboard/Chat links, light/dark theme toggle, and **Log out**.
- **Protected Dashboard (`/dashboard`)**: Loads `ApiEndpoint.DASHBOARD` with time-of-day greeting, `Ask Aria` CTA beside the greeting (pinned full-width at the bottom on mobile), user role badge, container-query responsive stats, and relative activity timestamps.
- **Chat Drawer (`/chat`)**: Docked beside Dashboard on desktop/tablet and full-screen on mobile (with a centered 3-column header and `Back` button labelled `"Back to dashboard"`); displays user and bot messages with 30-minute/new-day time dividers, smart auto-scroll (respects manual scroll-up with a floating `Latest message` button), typing indicator, inline **Retry** on both failed sends (`'failed'`) and interrupted streams (`'cut'`, restarting inside the same bubble), and `401` session-expiry redirect.

### Bonus Features

- **Word-by-Word SSE Streaming**: Consumes `POST /api/chat/stream` via `HttpService.postStream()` (`SseClient`), with a **Stream** switch in the chat header to test both SSE streaming and standard `POST /api/chat`.
- **Chat History Persistence**: Hydrates immediately from user-scoped `localStorage` cache (`aria_chat_history_<username>`) and syncs with `GET /api/messages`.
- **Light & Dark Themes**: Persisted petrol-teal + warm-yellow light and dark themes via `ThemeStore`.
- **Mobile Polish (`<700px`)**: Strict 6-step mobile type scale (`38 / 28 / 22 / 18 / 16 / 14px`), `16px` inputs to prevent iOS zoom, and `>= 44px` touch targets across all views.
- **Empty Input & Loading Guards**: Disables Send and Retry buttons while Aria is answering or when input is empty/whitespace.
- **Unit Tests (Vitest)**: **21 passing tests** across 8 spec files (`HttpService`, `authGuard`, `authTokenInterceptor` + `authErrorInterceptor`, `ChatStore`, `ChatMessageComponent`, `AppLayout` parent routing, `createAsyncResource` + `AuthStore` continuity, and `App` shell).
- **Accessibility**: Semantic landmarks, skip link, unique route `<title>`s, explicit `<label for>` associations, `aria-live` regions, `:focus-visible` outlines, IME-safe `Enter` to send (`Shift+Enter` for newline, `Escape` to close chat), and focus routing across pages.

---

## Code Quality & Tooling

- **ESLint (`angular-eslint` flat config)** ([`eslint.config.js`](./eslint.config.js)): Enforces `@eslint/js` recommended, `typescript-eslint` recommended + stylistic, `angular-eslint` TypeScript + template + accessibility rules, `app` selector conventions, and `ChangeDetectionStrategy.OnPush`.
- **Prettier & EditorConfig** ([`.prettierrc`](./.prettierrc), [`.prettierignore`](./.prettierignore), [`.editorconfig`](./.editorconfig)): Consistent formatting across TypeScript, Angular HTML templates (`parser: "angular"`), CSS, and JSON, wired conflict-free with `eslint-config-prettier`.
- **Husky + `lint-staged`** ([`.husky/pre-commit`](./.husky/pre-commit)): Automatically runs Prettier and ESLint on staged files before every commit.

---

## Local Setup & Commands

**Prerequisites:** Node.js 20+ and npm 10+.

```bash
# Install dependencies
npm install

# Run the development server (http://localhost:4200)
npm start

# Lint TypeScript and Angular templates
npm run lint

# Format source files / check formatting
npm run format
npm run format:check

# Run unit tests once
npx ng test --watch=false

# Build for production
npm run build
```

---

## Deployment (Vercel)

[`vercel.json`](./vercel.json) is configured for Angular's build output (`dist/aria-chatbot/browser`) and SPA fallback rewrites so direct visits or page refreshes on `/dashboard`, `/chat`, and `/login` resolve cleanly.

The repository is linked to Vercel with automatic production deployments from `main`:

- **Live URL:** https://aria-chatbot-zeta.vercel.app

---

## Trade-offs & Future Improvements

- **Token Storage in `localStorage`**: Used to persist the mock Bearer token across refreshes without a cookie-issuing backend. In production with a first-party API, `HttpOnly`, `SameSite=Lax` cookies would be preferred to reduce XSS exposure.
- **SSE via `fetch()` instead of `HttpClient`**: Native `EventSource` cannot send `POST` bodies or `Authorization` headers, and Angular's `HttpClient` does not expose a clean `ReadableStream`. `SseClient` encapsulates `fetch()` + `AbortController` as a pure transport and throws `SseHttpError`, allowing `ChatStore` to trigger `AuthStore.handleSessionExpired()` on `401` just like `authErrorInterceptor`.
- **Future Enhancements**: Add automated Playwright E2E tests covering the 5th-message `401` re-authentication flow and multi-tab session sync via `window` `storage` events.
