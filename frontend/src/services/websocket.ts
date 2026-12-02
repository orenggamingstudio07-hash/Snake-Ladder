import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';

const WS_BASE_URL = import.meta.env.VITE_WS_URL || 'http://localhost:8080/ws';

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

