import type { ReactElement } from 'react';

import { useFeatureFlagVariantKey } from '@posthog/react';

import { ANALYTICS_EVENT, trackEvent } from '@/api/core';
import type { MyPageResponse } from '@/api/types';
import { USER_ROLES } from '@/constants/roles';
import { useAuth } from '@/contexts';

import { toActivityWeek, type ActivityWeek } from '../activityWeeks';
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

export const ActivityExperiment = (
  props: ActivityExperimentProps,
): ReactElement => {
  const { user } = useAuth();

  return user?.role === USER_ROLES.ADMIN ? (
    <RunningGrassCard {...props} />
  ) : (
    <ActivityVariant {...props} />
  );
};

const ActivityVariant = (props: ActivityExperimentProps): ReactElement => {
  const variant = useFeatureFlagVariantKey(RUNNING_GRASS_FEATURE_FLAG);

  if (variant !== 'test') {
    return (
      <ActivitySummaryCard
        participation={props.participation}
        onViewActivity={props.onViewActivity}
      />
    );
  }

  return (
    <RunningGrassCard
      {...props}
      onSelectWeek={({ count }) =>
        trackEvent(ANALYTICS_EVENT.RUNNING_GRASS_WEEK_CLICKED, { count })
      }
    />
  );
};

type RunningGrassCardProps = ActivityExperimentProps & {
  onSelectWeek?: (week: ActivityWeek) => void;
};

const RunningGrassCard = ({
  participation,
  weeklyActivities,
  onSelectWeek,
  onViewActivity,
  onViewEvents,
}: RunningGrassCardProps): ReactElement => (
  <ActivitySummaryCard
    participation={participation}
    weeks={weeklyActivities.map(toActivityWeek)}
    onSelectWeek={onSelectWeek}
    onViewActivity={
      participation.totalCount === 0 ? onViewEvents : onViewActivity
    }
  />
);
