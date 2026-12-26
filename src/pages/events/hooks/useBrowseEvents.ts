import { useSuspenseQuery } from "@tanstack/react-query";

import { useAuth } from '@/contexts';

import { api } from "@/api/services";
import type {
  EventListTab,
  EventListTypeFilter,
  RecruitStatusFilter,
} from "@/api/types";

import { eventListQueryKeys } from "../queryKeys";

type BrowseEventsParams = {
  tab: EventListTab;
  type: EventListTypeFilter;
  recruitStatus: RecruitStatusFilter;
  page: number;
};

export const useBrowseEvents = (params: BrowseEventsParams) => {
  const { user } = useAuth();
  return useSuspenseQuery({
    queryKey: eventListQueryKeys.list({ ...params, keyword: "" }, user?.userId ?? null),
    queryFn: () => api.event.allGet(params),
  });
};
