import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

const getWsBaseUrl = (): string => {
  if (import.meta.env.VITE_WS_URL) {
    return import.meta.env.VITE_WS_URL;
  }
  if (typeof window !== 'undefined' && window.location.hostname) {
    const { protocol, hostname, origin } = window.location;
    const isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname.startsWith('192.168.');
    if (protocol === 'https:' && !isLocal) {
      return `${origin}/ws`;
    }
    return `http://${hostname}:8080/ws`;
  }
  return 'http://localhost:8080/ws';
};

const WS_BASE_URL = getWsBaseUrl();

export interface StompClientOptions {
  onConnect?: () => void;
  onDisconnect?: () => void;
  onError?: (error: unknown) => void;
}

export const createWebSocketClient = (options: StompClientOptions = {}): Client => {
  const client = new Client({
    webSocketFactory: () => new SockJS(WS_BASE_URL),
    reconnectDelay: 1000,
    heartbeatIncoming: 3000,
    heartbeatOutgoing: 3000,
    debug: () => {},
    onConnect: () => {
      options.onConnect?.();
    },
    onDisconnect: () => {
      options.onDisconnect?.();
    },
    onStompError: (frame) => {
      options.onError?.(frame);
    },
  });

  return client;
};

