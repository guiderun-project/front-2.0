import { useSuspenseQuery } from '@tanstack/react-query';

import { api } from '@/api/services';
import type { MyActivityEventsResponse } from '@/api/types';
import { useAuth } from '@/contexts';
import { myQueryKeys } from '@/pages/my/queryKeys';

export const useWeekEvents = (startDate: string, endDate: string) => {
  const { user } = useAuth();

  return useSuspenseQuery({
    queryKey: myQueryKeys.weekEvents(user?.userId, startDate),
    queryFn: async () => {
      const items: MyActivityEventsResponse['items'] = [];
      let hasNext = true;

      for (let page = 0; hasNext; page++) {
        const response = await api.user.activityEventsGet({
          startDate,
          endDate,
          attendedOnly: true,
          page,
        });

        items.push(...response.items);
        hasNext = response.pagination.hasNext;
      }

      return items;
    },
  });
};
