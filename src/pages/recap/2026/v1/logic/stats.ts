import type { Member, Partner, Season } from '../types';
import {
  SEASON_ORDER,
  computeMaxConsecutiveWeeks,
  countDaysSince,
  getDayOfWeek,
  getLongestStreak,
  getMonth,
  getSeason,
  uniqueSorted,
} from './dates';

export const RECAP_YEAR = 2026;
/** 며칠째인지 세는 기준일. 여는 날에 따라 달라지지 않게 연말로 고정한다. */
export const RECAP_END_DATE = '2026-12-31';

const WEEKDAY = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

/** 기획서 2장 데이터 사전. 장표와 카드는 이 값만 본다. */
export type Stats = {
  member: Member;
  a: number;
  t: number;
  r: number;
  months: number[];
  h: number;
  peak: number;
  peakMonths: number[];
  w: number;
  streak: { from: number; to: number } | null;
  /** 가장 많이 달린 요일. 동률이면 unique 가 false */
  weekday: { label: string; count: number; unique: boolean };
  seasons: Record<Season, number>;
  sc: number;
  topSeasons: Season[];
  allEvening: boolean;
  firstThisYear: boolean;
  /** 첫 모임과 두 번째 모임 사이의 일수 */
  secondGap: number | null;
  firstRaceThisYear: boolean;
  /** 연차 */
  y: number;
  fday: number;
  sday: number;
  joinedThisYear: boolean;
  p: number | null;
  n: number;
  q: number;
  c: number;
  /** 가장 많이 함께한 파트너들 */
  leaders: Partner[];
  f: number;
  /** 훈련과 대회를 모두 함께한 파트너 중 합계가 가장 큰 사람 */
  duo: Partner | null;
};

const matches = (partner: Partner) => partner.training + partner.race;

const fullYearsSince = (date: string): number => {
  const [year, month, day] = date.split('-').map(Number);
  const [endYear, endMonth, endDay] = RECAP_END_DATE.split('-').map(Number);
  return endYear - year - (endMonth < month || (endMonth === month && endDay < day) ? 1 : 0);
};

export const deriveStats = (member: Member): Stats => {
  const dates = member.attendance.map((item) => item.date).sort();
  const months = Array.from({ length: 12 }, (_, i) => dates.filter((date) => getMonth(date) === i + 1).length);
  const peak = Math.max(0, ...months);
  const seasons = Object.fromEntries(
    SEASON_ORDER.map((season) => [season, dates.filter((date) => getSeason(date) === season).length]),
  ) as Record<Season, number>;
  const seasonMax = Math.max(...Object.values(seasons));
  const days = WEEKDAY.map((_, day) => dates.filter((date) => getDayOfWeek(date) === day).length);
  const dmax = Math.max(...days);
  const streak = getLongestStreak(dates);
  const firstThisYear = member.firstDate?.startsWith(String(RECAP_YEAR)) ?? false;
  const all = uniqueSorted(dates);
  const partners = member.partners;
  const c = Math.max(0, ...(partners ?? []).map(matches));
  const duos = (partners ?? [])
    .filter((p) => p.training >= 1 && p.race >= 1)
    .sort((x, y) => matches(y) - matches(x) || x.id.localeCompare(y.id));
  const since = member.firstDate && member.firstDate < member.joinedAt ? member.firstDate : member.joinedAt;

  return {
    member,
    a: dates.length,
    t: member.attendance.filter((item) => item.kind === 'training').length,
    r: member.attendance.filter((item) => item.kind === 'race').length,
    months,
    h: months.filter((count) => count > 0).length,
    peak,
    peakMonths: months.flatMap((count, i) => (peak > 0 && count === peak ? [i + 1] : [])),
    w: computeMaxConsecutiveWeeks(dates),
    streak: streak && { from: getMonth(streak.from), to: getMonth(streak.to) },
    weekday: {
      label: WEEKDAY[days.indexOf(dmax)],
      count: dmax,
      unique: days.filter((count) => count === dmax).length === 1,
    },
    seasons,
    sc: SEASON_ORDER.filter((season) => seasons[season] > 0).length,
    topSeasons: SEASON_ORDER.filter((season) => seasonMax > 0 && seasons[season] === seasonMax),
    allEvening: dates.length > 0 && member.attendance.every((item) => item.evening),
    firstThisYear,
    secondGap: firstThisYear && all.length >= 2 ? countDaysSince(all[0], all[1]) - 1 : null,
    firstRaceThisYear: member.firstRaceDate?.startsWith(String(RECAP_YEAR)) ?? false,
    y: member.firstDate ? fullYearsSince(member.firstDate) + 1 : 0,
    fday: member.firstDate ? countDaysSince(member.firstDate, RECAP_END_DATE) : 0,
    sday: countDaysSince(since, RECAP_END_DATE),
    joinedThisYear: member.joinedAt.startsWith(String(RECAP_YEAR)),
    p: partners === null ? null : partners.length,
    n: (partners ?? []).filter((p) => p.newThisYear).length,
    q: (partners ?? []).filter((p) => matches(p) >= 2).length,
    c,
    leaders: (partners ?? []).filter((p) => matches(p) === c),
    f: (partners ?? []).filter((p) => p.firstRunWithMe).length,
    duo: duos[0] ?? null,
  };
};
