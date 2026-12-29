import { useSuspenseQuery } from '@tanstack/react-query';

import { setPersonPropertiesOnce } from '@/api/core';
import { api } from '@/api/services';
import { useAuth } from '@/contexts';
import { getRunningGrassSegment } from '@/pages/my/activityWeeks';
import { myQueryKeys } from '@/pages/my/queryKeys';

export const useMyPage = () => {
  const { user } = useAuth();

  return useSuspenseQuery({
    queryKey: myQueryKeys.myPage(user?.userId),
    queryFn: async () => {
      const myPage = await api.user.myPageGet();
      const { weeklyActivities } = myPage.participation;

      if (weeklyActivities) {
        setPersonPropertiesOnce({
          runningGrassSegment: getRunningGrassSegment(weeklyActivities),
        });
      }

      return myPage;
    },
  });
};
