export interface GamotechLaunchSession {
  token: string;
  partnerCode: string;
  gid: string;
  gameCode: string;
  username: string;
  userId: string | null;
  currency: string;
  lang: string;
  extsess: string | null;
  closeUrl: string | null;
}

const SESSION_STORAGE_KEY = 'gamotech_launch_session';

export function captureGamotechSessionFromUrl(
  search: string = typeof window !== 'undefined' ? window.location.search : ''
): GamotechLaunchSession | null {
  if (typeof window === 'undefined') return null;

  const params = new URLSearchParams(search || '');
  const token = params.get('token')?.trim();
  const partnerCode = params.get('partner_code')?.trim();

  if (token && partnerCode) {
    const parsed: GamotechLaunchSession = {
      token,
      partnerCode: partnerCode.toUpperCase(),
      gid: params.get('gid')?.trim() || '',
      gameCode: params.get('game_code')?.trim() || 'snake-ladder',
      username: params.get('username')?.trim() || 'Player',
      userId: params.get('user_id')?.trim() || null,
      currency: (params.get('currency')?.trim() || 'INR').toUpperCase(),
      lang: (params.get('lang')?.trim() || 'en').toLowerCase(),
      extsess: params.get('extsess')?.trim() || null,
      closeUrl: params.get('close_url')?.trim() || null,
    };
    try {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(parsed));
    } catch {
      // Ignore sessionStorage restrictions
    }
    return parsed;
  }

  return getGamotechSession();
}

export function getGamotechSession(): GamotechLaunchSession | null {
  if (typeof window === 'undefined' || !window.sessionStorage) return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GamotechLaunchSession;
    if (!parsed?.token || !parsed?.partnerCode) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function clearGamotechSession(): void {
  if (typeof window === 'undefined' || !window.sessionStorage) return;
  try {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // Ignore storage issues
  }
}

export function exitToOperatorLobby(closeUrlOverride?: string | null): void {
  if (typeof window === 'undefined') return;
  const closeUrl = closeUrlOverride ?? getGamotechSession()?.closeUrl;
  if (!closeUrl) {
    window.close();
    return;
  }
  try {
    (window.top || window).location.href = closeUrl;
  } catch {
    window.location.href = closeUrl;
  }
}
