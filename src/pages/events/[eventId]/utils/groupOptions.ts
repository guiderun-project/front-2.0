import type { UserType } from '@/api/types';
import { EVENT_CATEGORIES, EVENT_TYPES } from '@/api/constants';
import type { SelectOptions } from '@/components';

import {
  COMPETITION_COURSE_OPTIONS,
  createGeneralTrainingOptions,
  GROUP_TRAINING_OPTIONS,
  type EventVisibleRunningGroup,
} from '../constants';
import type { EventGroupLabelContext } from './groupLabel';

export const getEventGroupOptions = (
  context: EventGroupLabelContext,
  userType: UserType,
): SelectOptions<EventVisibleRunningGroup> => {
  if (context.eventType === EVENT_TYPES.COMPETITION) {
    return COMPETITION_COURSE_OPTIONS;
  }

  if (context.eventCategory === EVENT_CATEGORIES.GROUP) {
    return GROUP_TRAINING_OPTIONS;
  }

  return createGeneralTrainingOptions(userType);
};
