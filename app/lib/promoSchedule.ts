import { useEffect, useState } from 'react';

/**
 * Seasonal promotion schedule (South Africa Standard Time, UTC+2).
 *
 * - Before 22 Dec 2026 00:00 SAST: Christmas Special banner + Christmas Sale menu item
 * - 22 Dec 2026 00:00 SAST – 5 Jan 2027 00:00 SAST: Festive Notice banner (no Christmas Sale menu)
 * - From 5 Jan 2027 00:00 SAST onward: Standard hero slides only (no Christmas Sale menu)
 */
export const CHRISTMAS_END_ISO = '2026-12-22T00:00:00+02:00';
export const FESTIVE_NOTICE_END_ISO = '2027-01-05T00:00:00+02:00';

const CHRISTMAS_END_MS = Date.parse(CHRISTMAS_END_ISO);
const FESTIVE_NOTICE_END_MS = Date.parse(FESTIVE_NOTICE_END_ISO);

export type SeasonalPromoPhase = 'christmas' | 'festive-notice' | 'default';

export function getSeasonalPromoPhase(now: Date = new Date()): SeasonalPromoPhase {
  const ms = now.getTime();
  if (ms < CHRISTMAS_END_MS) {
    return 'christmas';
  }
  if (ms < FESTIVE_NOTICE_END_MS) {
    return 'festive-notice';
  }
  return 'default';
}

export function isChristmasSaleActive(now: Date = new Date()): boolean {
  return getSeasonalPromoPhase(now) === 'christmas';
}

export function isFestiveNoticeActive(now: Date = new Date()): boolean {
  return getSeasonalPromoPhase(now) === 'festive-notice';
}

function getPreviewPhaseFromSearch(): SeasonalPromoPhase | null {
  if (typeof window === 'undefined') return null;
  const param = new URLSearchParams(window.location.search).get('promo');
  if (param === 'christmas' || param === 'festive-notice' || param === 'default') {
    return param;
  }
  return null;
}

/**
 * React hook returning the active seasonal promo phase.
 *
 * Re-checks on mount (so even CDN-cached HTML updates immediately after the
 * scheduled cutover) and supports `?promo=christmas|festive-notice|default`
 * in the URL for previewing scheduled states ahead of time.
 */
export function useSeasonalPromoPhase(): SeasonalPromoPhase {
  const [phase, setPhase] = useState<SeasonalPromoPhase>(() => getSeasonalPromoPhase());

  useEffect(() => {
    const preview = getPreviewPhaseFromSearch();
    if (preview) {
      setPhase(preview);
      return;
    }

    const syncPhase = () => setPhase(getSeasonalPromoPhase());
    syncPhase();

    const nowMs = Date.now();
    const nextTransitionMs =
      nowMs < CHRISTMAS_END_MS
        ? CHRISTMAS_END_MS - nowMs
        : nowMs < FESTIVE_NOTICE_END_MS
          ? FESTIVE_NOTICE_END_MS - nowMs
          : null;

    // Schedule an automatic in-tab switch if the boundary is within 24 hours
    if (nextTransitionMs !== null && nextTransitionMs <= 24 * 60 * 60 * 1000) {
      const timer = window.setTimeout(syncPhase, nextTransitionMs + 50);
      return () => window.clearTimeout(timer);
    }
  }, []);

  return phase;
}
