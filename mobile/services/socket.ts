export const SOCKET_URL =
  process.env.EXPO_PUBLIC_SOCKET_URL || 'http://localhost:5001';

type SocketCallback = (...args: any[]) => void;

interface MinimalSocket {
  on: (event: string, cb: SocketCallback) => void;
  off: (event: string, cb?: SocketCallback) => void;
  emit: (event: string, ...args: any[]) => void;
  disconnect?: () => void;
}

class SocketService {
  private socket: MinimalSocket | null = null;
  private listeners: Record<string, SocketCallback[]> = {};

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
        });

        this.socket?.on('disconnect', () => {
          console.log('[LifeLink Socket] Disconnected');
        });
      } catch (err) {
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
    this.socket?.disconnect?.();
    this.socket = null;
  }
}

export const socketService = new SocketService();
