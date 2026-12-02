import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  captureGamotechSessionFromUrl,
  getGamotechSession,
  clearGamotechSession,
} from '../gamotechSession';
import { formatRupees } from '../platformBridge';
import { useOperatorStore } from '../../store/useOperatorStore';
import * as api from '../../services/api';

describe('Gamotech Launch & Session Boot', () => {
  beforeEach(() => {
    window.sessionStorage.clear();
    clearGamotechSession();
    useOperatorStore.setState({
      session: null,
      balance: null,
      isConfigured: false,
      isLoadingBalance: false,
      sessionExpired: false,
      balanceError: null,
    });
    vi.restoreAllMocks();
  });

  it('parses all launch query parameters and formats active ISO currency', () => {
    const session = captureGamotechSessionFromUrl(
      '?token=1e5e5ad8-tok&partner_code=alpha-test&gid=1001&game_code=snl&username=Vikram99&user_id=u-88&currency=USD&lang=en&extsess=ext-1&close_url=https%3A%2F%2Flobby.example.com'
    );

    expect(session).toEqual({
      token: '1e5e5ad8-tok',
      partnerCode: 'ALPHA-TEST',
      gid: '1001',
      gameCode: 'snl',
      username: 'Vikram99',
      userId: 'u-88',
      currency: 'USD',
      lang: 'en',
      extsess: 'ext-1',
      closeUrl: 'https://lobby.example.com',
    });

    expect(getGamotechSession()?.partnerCode).toBe('ALPHA-TEST');
    expect(formatRupees(52.75)).toBe('$52.75');
    expect(formatRupees(95, 'EUR')).toBe('€95');
    expect(formatRupees(95, 'INR')).toBe('₹95');
  });

  it('boots session and fetches authoritative balance via backend proxy endpoint', async () => {
    const spy = vi.spyOn(api, 'fetchOperatorBalanceApi').mockResolvedValue({
      status: true,
      configured: true,
      balance: 250.5,
      errorCode: null,
      message: '250.50',
      sessionExpired: false,
    });

    await useOperatorStore
      .getState()
      .bootFromUrl('?token=tok-1&partner_code=ALPHA-TEST&gid=1001&game_code=snl&username=Roshan');

    expect(spy).toHaveBeenCalledWith({
      token: 'tok-1',
      partnerCode: 'ALPHA-TEST',
    });
    expect(useOperatorStore.getState().balance).toBe(250.5);
    expect(useOperatorStore.getState().sessionExpired).toBe(false);
  });

  it('marks session expired when backend reports ERR-0011', async () => {
    vi.spyOn(api, 'fetchOperatorBalanceApi').mockResolvedValue({
      status: false,
      configured: true,
      balance: null,
      errorCode: 'ERR-0011',
      message: 'ERR-0011: Invalid session token.',
      sessionExpired: true,
    });

    await useOperatorStore
      .getState()
      .bootFromUrl('?token=bad-tok&partner_code=ALPHA-TEST&gid=1001&game_code=snl&username=Roshan');

    expect(useOperatorStore.getState().sessionExpired).toBe(true);
    expect(useOperatorStore.getState().balanceError).toContain('ERR-0011');
  });
});
