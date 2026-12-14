import { useState, useEffect, useCallback } from 'react';
import {
  CHRISTMAS_EXPIRY_MS,
  SNOWFALL_EXPIRY_MS,
  SeasonalPromoState,
  getSeasonalPromoState,
} from '../../lib/pricing';

/**
 * Reactively monitors the centralized seasonal promotion schedule.
 * Automatically re-evaluates on mount, visibilitychange, focus, periodic 30s checks,
 * and exact expiration boundary timeouts (Dec 26, 2026 & Jan 6, 2027 America/New_York).
 */
export function useSeasonalPromo(): SeasonalPromoState {
  const [state, setState] = useState<SeasonalPromoState>(() => getSeasonalPromoState(Date.now()));

  const refreshState = useCallback(() => {
    const next = getSeasonalPromoState(Date.now());
    setState((prev) =>
      prev.isChristmasActive === next.isChristmasActive &&
      prev.isSnowfallActive === next.isSnowfallActive &&
      prev.activeCouponCode === next.activeCouponCode
        ? prev
        : next
    );
  }, []);

  useEffect(() => {
    refreshState();

    const handleVisibility = () => {
      if (!document.hidden) {
        refreshState();
      }
    };

    const handleFocus = () => {
      refreshState();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);

    // Periodic check while tab stays open
    const intervalId = window.setInterval(refreshState, 30_000);

    // Exact boundary timeouts (capped below 24h max setTimeout safe limit if far in future)
    const MAX_TIMEOUT_MS = 2_147_483_647;
    const now = Date.now();
    const timers: number[] = [];

    const xmasDelay = CHRISTMAS_EXPIRY_MS - now;
    if (xmasDelay > 0 && xmasDelay <= MAX_TIMEOUT_MS) {
      timers.push(window.setTimeout(refreshState, xmasDelay + 50));
    }

    const snowDelay = SNOWFALL_EXPIRY_MS - now;
    if (snowDelay > 0 && snowDelay <= MAX_TIMEOUT_MS) {
      timers.push(window.setTimeout(refreshState, snowDelay + 50));
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
      window.clearInterval(intervalId);
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [refreshState]);

  return state;
}
