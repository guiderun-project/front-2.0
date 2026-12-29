import type { ReactElement } from 'react';

import { useFeatureFlagVariantKey } from '@posthog/react';

import { ANALYTICS_EVENT, trackEvent } from '@/api/core';
import type { MyPageResponse } from '@/api/types';

import { toActivityWeek } from '../activityWeeks';
import { ActivitySummaryCard } from './ActivitySummaryCard';

const RUNNING_GRASS_FEATURE_FLAG = 'mypage-running-grass';

type ActivityExperimentProps = {
  participation: MyPageResponse['participation'];
  weeklyActivities: NonNullable<
    MyPageResponse['participation']['weeklyActivities']
  >;
  onViewActivity: () => void;
  onViewEvents: () => void;
};

export const ActivityExperiment = ({
  participation,
  weeklyActivities,
  onViewActivity,
  onViewEvents,
}: ActivityExperimentProps): ReactElement => {
  const variant = useFeatureFlagVariantKey(RUNNING_GRASS_FEATURE_FLAG);

  if (variant !== 'test') {
    return (
      <ActivitySummaryCard
        participation={participation}
        onViewActivity={onViewActivity}
      />
    );
  }

  return (
    <ActivitySummaryCard
      participation={participation}
      weeks={weeklyActivities.map(toActivityWeek)}
      onSelectWeek={({ count }) =>
        trackEvent(ANALYTICS_EVENT.RUNNING_GRASS_WEEK_CLICKED, { count })
      }
      onViewActivity={
        participation.totalCount === 0 ? onViewEvents : onViewActivity
      }
    />
  );
};
