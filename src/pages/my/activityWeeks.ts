import type { MyActivityEventsResponse, MyPageResponse } from '@/api/types';

type WeeklyActivityItem = NonNullable<
  MyPageResponse['participation']['weeklyActivities']
>[number];

export type ActivityWeek = {
  label: string;
  startDate: string;
  endDate: string;
  count: number;
  events?: MyActivityEventsResponse['items'];
};

const DAY_MS = 86_400_000;

const toDateLabel = (time: number): string => {
  const date = new Date(time);

  return `${date.getUTCMonth() + 1}월 ${date.getUTCDate()}일`;
};

export const toActivityWeek = ({
  weekStartDate,
  count,
}: WeeklyActivityItem): ActivityWeek | null => {
  if (count === null) {
    return null;
  }

  const start = Date.parse(weekStartDate);
  const end = start + 6 * DAY_MS;

  return {
    label: `${toDateLabel(start)} ~ ${toDateLabel(end)}`,
    startDate: weekStartDate,
    endDate: new Date(end).toISOString().slice(0, 10),
    count,
  };
};
