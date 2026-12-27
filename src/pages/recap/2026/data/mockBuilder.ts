import { getDayOfWeek, getMonth, getWeekIndex, toDateString, uniqueSorted } from '../logic/dates';
import { RECAP_YEAR } from '../logic/stats';
import type { Attendance, Member, Partner, RecapGlobalStats, Role } from '../types';

const YEAR_FIRST_WEEK = getWeekIndex(toDateString(RECAP_YEAR, 1, 1));

const mulberry32 = (seed: number) => {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

const shuffle = <T,>(items: readonly T[], random: () => number): T[] => {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

const allDaysOf2026 = (): string[] => {
  const days: string[] = [];
  for (let month = 1; month <= 12; month += 1) {
    const last = new Date(Date.UTC(RECAP_YEAR, month, 0)).getUTCDate();
    for (let day = 1; day <= last; day += 1) {
      days.push(toDateString(RECAP_YEAR, month, day));
    }
  }
  return days;
};

/** 수·목·토 정기 훈련 + 일요일 대회 12회 */
const SUNDAYS = allDaysOf2026().filter((date) => getDayOfWeek(date) === 0);
export const RACE_DATES: readonly string[] = Array.from(
  { length: 12 },
  (_, index) => SUNDAYS[2 + index * 4],
);
const RACE_DATE_SET = new Set(RACE_DATES);
export const EVENT_DATES: readonly string[] = allDaysOf2026().filter(
  (date) => [3, 4, 6].includes(getDayOfWeek(date)) || RACE_DATE_SET.has(date),
);

const monthlyMeetings = Array.from({ length: 12 }, (_, i) => EVENT_DATES.filter((date) => getMonth(date) === i + 1).length);

const MOCK_CARD_RATES = Object.fromEntries(
  Object.entries({
    A00: 1, A01: 28, A02: 24, A03: 25, A04: 36, A07: 41, A08: 39, A09: 34, A10: 42,
    B01: 56, B02: 21, B03: 8, B04: 37, C01: 19, C02: 76, C03: 31, C04: 26, C05: 19, E01: 29, E02: 11,
  }).map(([id, count]) => [id, count / 274]),
);

/** 화면 확인용 가짜 전체 기록. */
export const MOCK_GLOBAL_STATS: RecapGlobalStats = {
  eventCount: EVENT_DATES.length,
  monthlyMeetings,
  matchedRunnerCount: 262,
  matchingCount: 1365,
  participantCount: 274,
  maxAttendance: { vi: 142, guide: 150 },
  topTenMin: { vi: 49, guide: 20 },
  newRunnerCount: 138,
  joinedThisYearCount: 298,
  memberCount: 810,
  hasRecruitingEvent: true,
  // 가짜 값이라 두 집단에 같은 비율을 쓴다.
  cardRates: { guide: MOCK_CARD_RATES, vi: MOCK_CARD_RATES },
};

/** month 월의 weekday(0=일) 모임 중 nth 번째(0부터) 날짜 */
export const on = (month: number, weekday: number, nth: number): string =>
  EVENT_DATES.filter((date) => getMonth(date) === month && getDayOfWeek(date) === weekday)[nth];

export type DateSpec = {
  /** 참여 가능한 날짜 조건. 기본은 모든 모임 */
  allow?: (date: string) => boolean;
  /** 조건과 무관하게 반드시 포함할 모임 날짜 */
  include?: readonly string[];
  /** 참여하지 않는 주 (1월 1일이 속한 주가 0) */
  weeksOff?: readonly number[];
  /** 목표 참여 횟수. 없으면 후보 전체 */
  target?: number;
  seed: number;
};

/** 같은 입력이면 항상 같은 날짜를 만든다. 모든 날짜는 실제 모임 날짜의 부분집합이다. */
export const buildParticipationDates = (spec: DateSpec): string[] => {
  const random = mulberry32(spec.seed);
  const off = new Set(spec.weeksOff ?? []);
  const include = new Set(spec.include ?? []);
  const selected = EVENT_DATES.filter(
    (date) =>
      include.has(date) ||
      ((spec.allow?.(date) ?? true) && !off.has(getWeekIndex(date) - YEAR_FIRST_WEEK)),
  );

  if (spec.target === undefined || selected.length <= spec.target) {
    return selected;
  }

  const result = new Set(selected);
  const weekOf = (date: string) => getWeekIndex(date) - YEAR_FIRST_WEEK;
  const countInWeek = (week: number) =>
    [...result].filter((date) => weekOf(date) === week).length;

  // 1단계: 한 주에 여러 번 참여한 날을 줄여 연속 참여를 유지한다.
  for (const date of shuffle(selected, random)) {
    if (result.size <= spec.target) break;
    if (!include.has(date) && countInWeek(weekOf(date)) > 1) result.delete(date);
  }
  // 2단계: 그래도 많으면 주 단위로 쉬어 간다.
  for (const date of shuffle([...result], random)) {
    if (result.size <= spec.target) break;
    if (!include.has(date)) result.delete(date);
  }

  return uniqueSorted([...result]);
};

const PARTNER_NAMES = [
  '김서연', '이도현', '박지우', '최민준', '정하은', '강서준', '조예린', '윤지호',
  '장수아', '임건우', '한유나', '오준서', '서지안', '신태오', '권다은', '황시우',
  '안소율', '송민재', '전하린', '홍지환', '문채원', '양도윤', '배서아', '백예준',
  '류하준', '노은서', '남주원', '심가온', '유나윤', '곽도하', '엄서진', '채우진',
  '표지민', '탁현우', '인세아', '맹재윤', '변하람', '함유찬', '구소은', '마시현',
  '길나린', '여승우', '석보라', '도해인', '진이든', '예다온', '용하랑', '선우진',
  '왕지유', '방서하', '봉이안', '모하윤', '설도영', '피나현', '하준영', '국세진',
  '천아린', '탄서우', '염지온', '위하엘',
];

export type PartnerSpec = {
  count: number;
  /** 올해 처음 동반한 파트너 수 */
  newThisYear?: number;
  /** 첫 모임을 나와 함께한 신규 러너 수 */
  firstRun?: number;
  /** 가장 많이 함께한 파트너와의 횟수 */
  top?: number;
  /** 두 번 이상 함께한 파트너 수 (가장 많이 함께한 파트너 포함) */
  repeat?: number;
  /** 가장 많이 함께한 파트너와 함께한 대회 수 */
  topRace?: number;
};

export const buildPartners = (spec: PartnerSpec, seed: number): Partner[] => {
  const names = shuffle(PARTNER_NAMES, mulberry32(seed));
  const newThisYear = spec.newThisYear ?? 0;
  const firstRun = spec.firstRun ?? 0;
  const top = spec.top ?? 1;
  const repeat = spec.repeat ?? (top >= 2 ? 1 : 0);

  return Array.from({ length: spec.count }, (_, index) => {
    const count = index === 0 ? top : index < repeat ? Math.max(1, Math.min(2, top - 1)) : 1;
    const race = index === 0 ? (spec.topRace ?? 0) : 0;
    return {
      id: `partner-${seed}-${String(index + 1).padStart(3, '0')}`,
      name: names[index % names.length],
      training: count - race,
      race,
      newThisYear: index >= spec.count - newThisYear,
      firstRunWithMe: index >= spec.count - firstRun,
    };
  });
};

export const toAttendance = (dates: readonly string[]): Attendance[] =>
  uniqueSorted(dates).map((date) => ({
    date,
    kind: RACE_DATE_SET.has(date) ? 'race' : 'training',
    // 수·목 정기 훈련은 저녁에, 토·일 모임은 아침에 연다.
    evening: [3, 4].includes(getDayOfWeek(date)),
  }));

export type MemberSpec = {
  id: string;
  name: string;
  role?: Role;
  dates: DateSpec | readonly string[];
  partners?: PartnerSpec | null;
  seed: number;
  /** 가이드런을 처음 만난 해에 참여를 시작했으면 비워 둔다 */
  firstDate?: string;
  joinedAt?: string;
  activeYears?: number[];
  lastYearCount?: number;
  firstRaceDate?: string;
  lifetimeCount?: number | null;
  lifetimePartners?: number;
};

export const buildMember = (spec: MemberSpec): Member => {
  const dates = Array.isArray(spec.dates)
    ? uniqueSorted(spec.dates as readonly string[])
    : buildParticipationDates(spec.dates as DateSpec);
  const firstDate = spec.firstDate ?? dates[0] ?? null;
  const partners = spec.partners === null ? null : buildPartners(spec.partners ?? { count: 0 }, spec.seed);
  const firstYear = firstDate ? Number(firstDate.slice(0, 4)) : RECAP_YEAR;

  return {
    id: spec.id,
    name: spec.name,
    role: spec.role ?? 'guide',
    joinedAt: spec.joinedAt ?? firstDate ?? toDateString(RECAP_YEAR, 1, 15),
    firstDate,
    firstRaceDate: spec.firstRaceDate ?? dates.find((date) => RACE_DATE_SET.has(date)) ?? null,
    activeYears:
      spec.activeYears ??
      (dates.length > 0
        ? Array.from({ length: RECAP_YEAR - firstYear + 1 }, (_, i) => firstYear + i)
        : []),
    lastYearCount: spec.lastYearCount ?? 0,
    lifetimeCount: spec.lifetimeCount === undefined ? dates.length : spec.lifetimeCount,
    lifetimePartners: spec.lifetimePartners ?? partners?.length ?? 0,
    attendance: toAttendance(dates),
    partners,
  };
};
