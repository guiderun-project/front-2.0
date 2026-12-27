import { ANALYTICS_EVENT } from '@/api/core';

import type { RecapViewer } from './data/recapApi';
import type { RunnerCard } from './types';

/** 리캡 공유로 들어온 링크를 구분한다. vite.config.ts 의 og:url 과 같은 값이어야 한다. */
export const SHARE_QUERY = '?share=recap2026';

export const RECAP_HOME_BANNER_STATE = { recapEntry: 'home_banner' } as const;

export type RecapEntry = 'home_banner' | 'share_link' | 'direct';

export type RecapEventName =
  | typeof ANALYTICS_EVENT.RECAP_STEP_VIEWED
  | typeof ANALYTICS_EVENT.RECAP_CARD_REVEALED
  | typeof ANALYTICS_EVENT.RECAP_CARD_SAVED
  | typeof ANALYTICS_EVENT.RECAP_SHARE_CLICKED
  | typeof ANALYTICS_EVENT.RECAP_CTA_CLICKED
  | typeof ANALYTICS_EVENT.RECAP_CLOSED
  | typeof ANALYTICS_EVENT.RECAP_LOAD_FAILED;

export type RecapCta = 'login' | 'signup' | 'home' | 'next_event' | 'restart' | 'retry';

export type RecapTrack = (event: RecapEventName, properties?: Record<string, unknown>) => void;

export type RecapCommonProperties = {
  viewer_kind: RecapViewer;
  is_participant: boolean | null;
  entry: RecapEntry;
};

export const getRecapEntry = (search: string, state: unknown): RecapEntry => {
  if (new URLSearchParams(search).get('share') === new URLSearchParams(SHARE_QUERY).get('share')) {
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
