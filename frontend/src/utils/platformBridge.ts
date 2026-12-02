import { getGamotechSession } from './gamotechSession';

export interface PlatformMatchStartedPayload {
  matchId: string;
  roomId: string;
  roomName: string;
  entryFee: number;
  maxPlayers: number;
  totalPool: number;
  winningAmount: number;
  playerId: string | null;
}

export interface PlatformMatchCompletedPayload {
  matchId: string;
  entryFee: number;
  totalPool: number;
  commissionAmount: number;
  winningAmount: number;
  isWinner: boolean;
  winnerId: string | null;
  playerId: string | null;
}

const CURRENCY_SYMBOLS: Record<string, string> = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
};

export function formatRupees(amount: number, currencyOverride?: string): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  const activeCurrency = (
    currencyOverride ||
    getGamotechSession()?.currency ||
    'INR'
  ).toUpperCase();
  const symbol = CURRENCY_SYMBOLS[activeCurrency] || `${activeCurrency} `;
  const formatted = Number.isInteger(safeAmount)
    ? `${safeAmount}`
    : safeAmount.toFixed(2).replace(/\.00$/, '');
  return `${symbol}${formatted}`;
}

function dispatchToHostPlatform(
  type: 'SNAKE_LADDER_MATCH_STARTED' | 'SNAKE_LADDER_MATCH_COMPLETED',
  payload: PlatformMatchStartedPayload | PlatformMatchCompletedPayload
): void {
  if (typeof window === 'undefined') return;

  window.dispatchEvent(new CustomEvent(type, { detail: payload }));

  try {
    if (window.parent && window.parent !== window) {
      window.parent.postMessage({ type, payload }, '*');
    }
  } catch {
    // Ignore cross-origin postMessage restriction when standalone
  }
}

export function emitMatchStarted(payload: PlatformMatchStartedPayload): void {
  dispatchToHostPlatform('SNAKE_LADDER_MATCH_STARTED', payload);
}

export function emitMatchCompleted(payload: PlatformMatchCompletedPayload): void {
  dispatchToHostPlatform('SNAKE_LADDER_MATCH_COMPLETED', payload);
}
