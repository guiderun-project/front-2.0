import type {
  Attendance,
  Match,
  Meeting,
  RecapSource,
} from '@/pages/recap/2026/aggregate';

export type Profile = {
  name: string;
  years: number;
  count: number;
  races: number;
  saturdays: number;
  partners: number;
  returning: number;
  newcomers: number;
  favorite: number;
};
const base: Profile = {
  name: '재석',
  years: 4,
  count: 124,
  races: 9,
  saturdays: 42,
  partners: 32,
  returning: 9,
  newcomers: 7,
  favorite: 12,
};
const sample = (label: string, values: Partial<Profile>, guest = false) => ({
  label,
  values: { ...base, ...values },
  guest,
});
const empty = {
  count: 0,
  races: 0,
  saturdays: 0,
  partners: 0,
  returning: 0,
  newcomers: 0,
  favorite: 0,
};
const full = {
  count: 60,
  races: 10,
  saturdays: 47,
  partners: 22,
  returning: 6,
  newcomers: 5,
  favorite: 6,
};
export const scenarios = [
  sample('장기 활동 사용자', {}),
  sample('신규 참가자', {
    name: '민지',
    years: 1,
    count: 14,
    races: 1,
    saturdays: 6,
    partners: 10,
    returning: 0,
    newcomers: 2,
    favorite: 3,
  }),
  sample('참여 1회', {
    ...empty,
    name: '하늘',
    years: 1,
    count: 1,
    partners: 1,
    favorite: 1,
  }),
  sample('파트너가 많은 사용자', {
    name: '주원',
    years: 2,
    count: 48,
    races: 3,
    saturdays: 17,
    partners: 41,
    returning: 3,
    newcomers: 6,
    favorite: 3,
  }),
  sample('같은 파트너와 자주 참여', {
    name: '윤서',
    years: 2,
    count: 18,
    races: 2,
    saturdays: 6,
    partners: 4,
    returning: 2,
    newcomers: 1,
    favorite: 12,
  }),
  sample('대회 중심 사용자', {
    name: '도윤',
    years: 2,
    count: 15,
    races: 10,
    saturdays: 10,
    partners: 8,
    returning: 1,
    newcomers: 2,
    favorite: 4,
  }),
  sample('토요일 중심 사용자', {
    name: '소영',
    years: 2,
    count: 25,
    races: 3,
    saturdays: 22,
    partners: 8,
    returning: 3,
    newcomers: 1,
    favorite: 6,
  }),
  sample('전체 조건 · 기존 참가자', { name: '다온', ...full }),
  sample('전체 조건 · 신규 참가자', {
    name: '다온',
    ...full,
    years: 1,
    returning: 0,
  }),
  sample('매칭 이력 없음', {
    ...empty,
    name: '수현',
    years: 2,
    count: 10,
    saturdays: 4,
  }),
  sample('활동 이력 없음', { ...empty, name: '현우' }),
  sample('비로그인', { ...empty, name: '' }, true),
];

const meetings: Meeting[] = [];
for (let day = 1; day <= 365; day++) {
  const date = new Date(Date.UTC(2026, 0, day));
  const weekday = date.getUTCDay();
  if (![2, 4, 6].includes(weekday) || day === 1) continue;
  const start = date.toISOString().slice(0, 10);
  const race = weekday === 6 && date.getUTCDate() <= 7;
  meetings.push({
    id: start,
    start,
    type: race ? 'race' : 'training',
    name: race
      ? 'GrP 함께 달리기 대회'
      : weekday === 6
        ? '한강 토요 훈련'
        : '서울숲 정기 훈련',
  });
}
const isSaturday = (event: Meeting) => new Date(event.start).getUTCDay() === 6;
const races = meetings.filter((e) => e.type === 'race');
const weekends = meetings.filter((e) => e.type === 'training' && isSaturday(e));
const weekdays = meetings.filter((e) => !isSaturday(e));
const clamp = (n: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Math.round(n)));
// Editing one count must not fabricate dates or impossible combinations.
export function normalize(input: Profile): Profile {
  const count = clamp(input.count, 0, meetings.length);
  const years = clamp(input.years, 1, 30);
  const raceCount = clamp(
    input.races,
    Math.max(0, count - weekends.length - weekdays.length),
    Math.min(count, races.length),
  );
  const saturdays = clamp(
    input.saturdays,
    Math.max(raceCount, count - weekdays.length),
    Math.min(count, raceCount + weekends.length),
  );
  const partners = clamp(input.partners, 0, 2 * count);
  const returning = years === 1 ? 0 : clamp(input.returning, 0, partners);
  const newcomers = clamp(
    input.newcomers,
    0,
    Math.min(198, partners - returning),
  );
  const favorite = partners
    ? clamp(input.favorite, 1, Math.min(count, count * 2 - partners + 1))
    : 0;
  return {
    ...input,
    name: input.name.trim() || '러너',
    count,
    years,
    races: raceCount,
    saturdays,
    partners,
    returning,
    newcomers,
    favorite,
  };
}

function spread(events: Meeting[], count: number) {
  return Array.from(
    { length: count },
    (_, i) => events[Math.floor(((i + 0.5) * events.length) / count)],
  );
}

export function mockSource(profile: Profile, guest = false): RecapSource {
  const p = normalize(profile);
  const chosen = [
    ...spread(races, p.races),
    ...spread(weekends, p.saturdays - p.races),
    ...spread(weekdays, p.count - p.saturdays),
  ].sort((a, b) => a.start.localeCompare(b.start));
  const history: Attendance[] = chosen.map((event) => ({
    ...event,
    status: 'attended',
    partners: [],
  }));
  const names = [
    '지우',
    '민서',
    '서진',
    '은우',
    '현진',
    '한결',
    '수빈',
    '지호',
    '지민',
    '유진',
    '해솔',
    '다은',
  ];
  const people: Match[] = Array.from({ length: p.partners }, (_, i) => ({
    id: 'partner-' + i,
    name: names[i] ?? '러너 ' + (i + 1),
    firstParticipation: '2024-03-02',
  }));
  const assign = (index: number, person: Match) => {
    history[index].partners.push(person);
  };
  // Reserve evenly spaced dates for the most frequent partner, then fill open slots.
  for (let i = 0; i < p.favorite; i++)
    assign(Math.floor((i * p.count) / p.favorite), people[0]);
  const others = people.slice(1);
  const slots = [...history.keys()].sort(
    (a, b) => history[a].partners.length - history[b].partners.length,
  );
  let cursor = 0;
  for (const person of others) {
    assign(slots[cursor++ % slots.length], person);
  }
  if (others.length) {
    for (const run of history) {
      if (!run.partners.length && cursor < others.length * p.favorite)
        run.partners.push(others[cursor++ % others.length]);
    }
  }
  for (const person of people.slice(p.returning, p.returning + p.newcomers)) {
    person.firstParticipation = history.find((run) =>
      run.partners.includes(person),
    )!.start;
  }
  if (p.years > 1) {
    const prior = (start: string, partners: Match[]) =>
      history.push({
        id: start,
        start,
        status: 'attended',
        partners,
        type: 'training',
        name: '한강 정기 훈련',
      });
    prior(`${2027 - p.years}-01-01`, []);
    for (let i = 0; i < p.returning; i += 2)
      prior(
        new Date(Date.UTC(2025, 0, 2 + i)).toISOString().slice(0, 10),
        people.slice(i, Math.min(i + 2, p.returning)),
      );
  }
  return {
    member: guest ? null : { id: 'me', name: p.name },
    history,
    meetings,
    totals: {
      participantCount: 623,
      newParticipantCount: 198,
      totalMatchingCount: 2486,
      uniquePairCount: 1573,
    },
  };
}

export async function fetchRecap(
  profile: Profile,
  guest: boolean,
  fail: boolean,
) {
  await new Promise((resolve) => setTimeout(resolve, 850));
  if (fail) throw new Error('Mock aggregation failure');
  return mockSource(profile, guest);
}
