import type { RecapUser } from './aggregate.ts';

export type RunnerType = {
  id: string;
  title: string;
  sky: [string, string];
  qualifies: (user: RecapUser) => boolean;
  reason: (user: RecapUser) => string;
};

// Ordered by recommendation priority. Artwork colors are fixed for PNG output.
export const rules = [
  {
    id: 'veteran',
    title: 'GrP 터줏대감',
    sky: ['#b9a4ff', '#f4edff'],
    qualifies: (u) => u.activityYears >= 3 && u.participationCount >= 30,
    reason: (u) =>
      `가이드런과 함께한 지 ${u.activityYears}년째,\n올해도 꾸준히 달렸어요.`,
  },
  {
    id: 'debut',
    title: '올해의 발견',
    sky: ['#afe976', '#f4ffd7'],
    qualifies: (u) => u.activityYears === 1 && u.participationCount >= 10,
    reason: (u) =>
      `올해 처음 가이드런을 시작해\n벌써 ${u.participationCount}번 함께했어요.`,
  },
  {
    id: 'saturday',
    title: '토요일의 단골손님',
    sky: ['#ffda66', '#fff7d7'],
    qualifies: (u) =>
      u.saturdayParticipationCount >= 10 &&
      u.saturdayParticipationCount * 10 >= u.participationCount * 7,
    reason: (u) =>
      `올해 토요일에만 ${u.saturdayParticipationCount}번을\n함께 달렸어요.`,
  },
  {
    id: 'social',
    title: 'GrP 마당발',
    sky: ['#59efd9', '#e2fffb'],
    qualifies: (u) => u.uniquePartnerCount >= 20,
    reason: (u) => `올해 ${u.uniquePartnerCount}명의 파트너와\n함께 달렸어요.`,
  },
  {
    id: 'welcome',
    title: '온보딩 전문가',
    sky: ['#61cff0', '#e5f6ff'],
    qualifies: (u) => u.newMemberPartnerCount >= 5,
    reason: (u) =>
      `올해 처음 가이드런에 온 러너 ${u.newMemberPartnerCount}명과\n첫걸음을 함께했어요.`,
  },
  {
    id: 'race',
    title: '레이스 컬렉터',
    sky: ['#919cff', '#e9efff'],
    qualifies: (u) => u.raceCount >= 5,
    reason: (u) => `올해 ${u.raceCount}개 대회에\n함께 출전했어요.`,
  },
  {
    id: 'friends',
    title: '죽마고우',
    sky: ['#ff9fc3', '#fff0f5'],
    qualifies: (u) => u.mostMatchedPartnerCount >= 5,
    reason: (u) =>
      `같은 파트너와 ${u.mostMatchedPartnerCount}번이나\n함께 달렸어요.`,
  },
  {
    id: 'stars',
    title: '인연 수집가',
    sky: ['#c9b0ff', '#f3efff'],
    qualifies: (u) => u.newPartnerCount >= 15,
    reason: (u) =>
      `올해 처음 함께 달린 파트너가\n${u.newPartnerCount}명이나 돼요.`,
  },
  {
    id: 'return',
    title: '오랜 인연',
    sky: ['#ffb989', '#fff1dd'],
    qualifies: (u) => u.returningPartnerCount >= 5,
    reason: (u) =>
      `작년에 이어 올해도 ${u.returningPartnerCount}명의\n파트너와 다시 달렸어요.`,
  },
  {
    id: 'team',
    title: '환상의 호흡',
    sky: ['#4bd4ca', '#defffa'],
    qualifies: (u) => u.trainingToRacePartnerCount >= 2,
    reason: (u) =>
      `훈련에서 만난 파트너 ${u.trainingToRacePartnerCount}명과\n대회까지 함께했어요.`,
  },
  {
    id: 'routine',
    title: '루틴의 정석',
    sky: ['#63b5ff', '#e4f5ff'],
    qualifies: (u) => u.maxConsecutiveWeeks >= 8,
    reason: (u) =>
      `${u.maxConsecutiveWeeks}주 연속으로\n가이드런에 참여했어요.`,
  },
  {
    id: 'romantic',
    title: '낭만주의자',
    sky: ['#ffbcd6', '#d2f3ff'],
    qualifies: (u) => u.participationSeasons.length === 4,
    reason: () => '봄부터 겨울까지 사계절을\n함께 달렸어요.',
  },
] as const satisfies readonly RunnerType[];
export const fallback = {
  id: 'first',
  title: '함께한 첫걸음',
  sky: ['#7adeff', '#fff6d4'],
  qualifies: (u) => u.participationCount > 0,
  reason: (u) =>
    u.activityYears === 1
      ? '2026년, 가이드런과\n첫걸음을 함께했어요.'
      : '올해도 가이드런과 소중한\n발걸음을 함께했어요.',
} as const satisfies RunnerType;
export const designs = [...rules, fallback];
export type Design = (typeof designs)[number];
export function selectCards(user: RecapUser | null): Design[] {
  if (!user?.participationCount) return [];
  const eligible = rules.filter((rule) => rule.qualifies(user));
  return eligible.length ? eligible.slice(0, 3) : [fallback];
}
