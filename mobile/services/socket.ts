import { getStoredToken, SOCKET_URL } from './api';

export { SOCKET_URL };

type SocketCallback = (...args: any[]) => void;

interface MinimalSocket {
  connected?: boolean;
  on: (event: string, cb: SocketCallback) => void;
  off: (event: string, cb?: SocketCallback) => void;
  emit: (event: string, ...args: any[]) => void;
  disconnect?: () => void;
}

class SocketService {
  private socket: MinimalSocket | null = null;
  private listeners: Record<string, SocketCallback[]> = {};
  private authenticatedUserId: string | null = null;

  init(): MinimalSocket {
    if (!this.socket) {
      try {
        const socketIoModule = require('socket.io-client');
        const ioFunc = socketIoModule.io || socketIoModule.default || socketIoModule;
        this.socket = ioFunc(SOCKET_URL, {
          transports: ['websocket', 'polling'],
          autoConnect: true,
          reconnection: true,
          reconnectionAttempts: 5,
        });

        this.socket?.on('connect', () => {
          console.log('[LifeLink Socket] Connected to:', SOCKET_URL);
          // Re-authenticate on initial connect and every reconnect
          void this.authenticate();
        });

        this.socket?.on('auth:success', (data: { userId?: string }) => {
          this.authenticatedUserId = data?.userId || null;
          console.log('[LifeLink Socket] Authenticated user:', this.authenticatedUserId);
        });

        this.socket?.on('auth:error', (err: { message?: string }) => {
          this.authenticatedUserId = null;
          console.warn('[LifeLink Socket] Auth error:', err?.message || 'Unauthorized');
        });

        this.socket?.on('disconnect', () => {
          this.authenticatedUserId = null;
          console.log('[LifeLink Socket] Disconnected');
        });
      } catch {
        console.warn('[LifeLink Socket] Fallback emitter active');
        this.socket = {
          on: (event, cb) => {
            if (!this.listeners[event]) this.listeners[event] = [];
            this.listeners[event].push(cb);
          },
          off: (event, cb) => {
            if (!this.listeners[event]) return;
            if (!cb) delete this.listeners[event];
            else this.listeners[event] = this.listeners[event].filter((f) => f !== cb);
          },
          emit: () => {},
          disconnect: () => {},
        };
      }
    }
    return this.socket as MinimalSocket;
  }

  async authenticate(tokenOverride?: string): Promise<boolean> {
    if (!this.socket) {
      this.init();
    }
    const token = tokenOverride || (await getStoredToken());
    if (!token || !this.socket) {
      return false;
    }
    this.socket.emit('register-user', { token });
    return true;
  }

  isAuthenticated(): boolean {
    return Boolean(this.authenticatedUserId);
  }

  getSocket(): MinimalSocket | null {
    if (!this.socket) {
      return this.init();
    }
    return this.socket;
  }

  joinRoom(room: string) {
    this.socket?.emit('join-request-room', { requestId: room });
  }

  sendMessage(requestId: string, senderId: string, senderName: string, message: string) {
    this.socket?.emit('chat:send', { requestId, senderId, senderName, message });
  }

  sendTyping(requestId: string, userName: string, isTyping: boolean) {
    this.socket?.emit('chat:typing', { requestId, userName, isTyping });
  }

  disconnect() {
    this.authenticatedUserId = null;
    this.socket?.disconnect?.();
    this.socket = null;
  }
}

export const socketService = new SocketService();
