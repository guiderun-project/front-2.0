import { EVENT_LIST_TABS, EVENT_LIST_TYPE_FILTERS, RECRUIT_STATUS_FILTERS } from '@/api/constants';
import { isApiError } from '@/api/core/apiError';
import { api } from '@/api/services';

import { RECAP_YEAR } from '../logic/stats';
import type { Member, RecapData } from '../types';
import { toGlobalStats, toMember } from './recapMapper';
import type { ScenarioId } from './scenarios';

export type RecapViewer = 'guest' | 'restricted' | 'member';

const RECAP_PATH = { year: RECAP_YEAR };
const SCENARIO_DELAY_MS = 500;

const fetchMember = async (): Promise<Member | null> => {
  try {
    return toMember(await api.recap.myRecordGet(RECAP_PATH));
  } catch (error) {
    if (isApiError(error) && error.status === 403) return null;
    throw error;
  }
};

const fetchHasRecruitingEvent = async (): Promise<boolean> => {
  try {
    const { pagination } = await api.event.allGet({
      tab: EVENT_LIST_TABS.UPCOMING,
      type: EVENT_LIST_TYPE_FILTERS.TOTAL,
      recruitStatus: RECRUIT_STATUS_FILTERS.OPEN,
      page: 1,
    });
    return pagination.totalCount >= 1;
  } catch {
    return false;
  }
};

export const fetchRecapData = async (viewer: RecapViewer): Promise<RecapData> => {
  const [summary, user] = await Promise.all([
    api.recap.summaryGet(RECAP_PATH),
    viewer === 'member' ? fetchMember() : null,
  ]);

  if (!user) {
    return {
      global: toGlobalStats(summary, false),
      session: { kind: viewer === 'guest' ? 'guest' : 'restricted' },
    };
  }

  const hasRecruitingEvent = user.attendance.length === 0 && (await fetchHasRecruitingEvent());
  return { global: toGlobalStats(summary, hasRecruitingEvent), session: { kind: 'member', user } };
};

export const fetchScenarioData = async (scenarioId: ScenarioId): Promise<RecapData> => {
  const { getScenario } = await import('./scenarios');
  await new Promise((resolve) => setTimeout(resolve, SCENARIO_DELAY_MS));
  return getScenario(scenarioId).build();
};
