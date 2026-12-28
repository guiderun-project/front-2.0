import { ANALYTICS_EVENT } from '@/api/core';

import type { RunnerCard } from './types';

export const RECAP_HOME_BANNER_STATE = { recapEntry: 'home_banner' } as const;

type RecapEntry = 'home_banner' | 'share_link' | 'direct';

type RecapEventName =
  | typeof ANALYTICS_EVENT.RECAP_STEP_VIEWED
  | typeof ANALYTICS_EVENT.RECAP_CARD_REVEALED
  | typeof ANALYTICS_EVENT.RECAP_CARD_SAVED
  | typeof ANALYTICS_EVENT.RECAP_SHARE_CLICKED
  | typeof ANALYTICS_EVENT.RECAP_CTA_CLICKED
  | typeof ANALYTICS_EVENT.RECAP_CLOSED
  | typeof ANALYTICS_EVENT.RECAP_LOAD_FAILED;

export type RecapCta = 'login' | 'signup' | 'home' | 'next_event' | 'restart' | 'retry';

export type RecapTrack = (event: RecapEventName, properties?: Record<string, unknown>) => void;

export const getRecapEntry = (search: string, state: unknown): RecapEntry => {
  // 이전에 공유된 링크에는 유입 구분용 쿼리스트링이 남아 있다.
  if (new URLSearchParams(search).get('share') === 'recap2026') {
    return 'share_link';
  }

  const isFromHomeBanner =
    typeof state === 'object' &&
    state !== null &&
    'recapEntry' in state &&
    state.recapEntry === RECAP_HOME_BANNER_STATE.recapEntry;

  return isFromHomeBanner ? 'home_banner' : 'direct';
};

export const toCardProperties = (card: RunnerCard, cardCount: number) => ({
  card_type_id: card.typeId,
  is_primary: card.isPrimary,
  card_count: cardCount,
});
