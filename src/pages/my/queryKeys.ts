export const myQueryKeys = {
  root: ['my'] as const,
  myPage: (userId?: string) => [...myQueryKeys.root, 'mypage', userId] as const,
  weekEvents: (userId: string | undefined, startDate: string) =>
    [...myQueryKeys.root, 'week-events', userId, startDate] as const,
};
