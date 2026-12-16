export class ApiEndpoint {
  private constructor() {}

  static readonly PUBLIC_HOME = '/api/public/home';
  static readonly LOGIN = '/api/auth/login';
  static readonly DASHBOARD = '/api/dashboard';
  static readonly MESSAGES = '/api/messages';
  static readonly CHAT = '/api/chat';
  static readonly CHAT_STREAM = '/api/chat/stream';
}
