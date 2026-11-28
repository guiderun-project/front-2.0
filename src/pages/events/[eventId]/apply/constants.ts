import type { EventCategory, EventType } from '@/api/types';

import {
  COMPETITION_COURSE_OPTIONS,
  EVENT_VISIBLE_RUNNING_GROUPS,
  GROUP_TRAINING_OPTIONS,
  type EventVisibleRunningGroup,
} from '../constants';
import { getEventPrimaryGroupLabel } from '../utils/groupLabel';

export type EventApplyGroupValue = EventVisibleRunningGroup;

export const EVENT_APPLY_GROUP_VALUES = EVENT_VISIBLE_RUNNING_GROUPS;
export const EVENT_APPLY_DETAIL_MAX_LENGTH = 100;

export { COMPETITION_COURSE_OPTIONS, GROUP_TRAINING_OPTIONS };

export const EVENT_TYPE_LABELS: Record<EventType, string> = {
  TRAINING: '훈련',
  COMPETITION: '대회',
};

export const getPrimarySelectLabel = (
  eventType: EventType,
  eventCategory: EventCategory,
): string => {
  return getEventPrimaryGroupLabel({ eventType, eventCategory });
};
