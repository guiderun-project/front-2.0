import type { Season } from '../types';

/**
 * 모든 날짜는 Asia/Seoul 기준 'YYYY-MM-DD' 문자열로 다룬다.
 * 타임존 변환 없이 문자열에서 달력 값을 직접 계산하므로 실행 환경의 타임존에 영향받지 않는다.
 */
const toUtcDays = (date: string): number => {
  const [year, month, day] = date.split('-').map(Number);
  return Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
};

/** 0 = 일요일 … 6 = 토요일 */
export const getDayOfWeek = (date: string): number => (toUtcDays(date) + 4) % 7;

/** 월요일 시작 주의 순번. 1970-01-01(목)이 기준이므로 +3 으로 월요일에 맞춘다. */
export const getWeekIndex = (date: string): number =>
  Math.floor((toUtcDays(date) + 3) / 7);

export const getMonth = (date: string): number => Number(date.slice(5, 7));

/** 3개월씩. 봄 3~5, 여름 6~8, 가을 9~11, 겨울 12·1·2월 */
export const getSeasonOfMonth = (month: number): Season => {
  if (month >= 3 && month <= 5) return 'spring';
  if (month >= 6 && month <= 8) return 'summer';
  if (month >= 9 && month <= 11) return 'autumn';
  return 'winter';
};

export const getSeason = (date: string): Season => getSeasonOfMonth(getMonth(date));

export const SEASON_ORDER: readonly Season[] = ['spring', 'summer', 'autumn', 'winter'];

export const SEASON_LABEL: Record<Season, string> = {
  spring: '봄',
  summer: '여름',
  autumn: '가을',
  winter: '겨울',
};

export const uniqueSorted = (dates: readonly string[]): string[] =>
  [...new Set(dates)].sort();

export const computeSeasons = (dates: readonly string[]): Season[] => {
  const found = new Set(dates.map(getSeason));
  return SEASON_ORDER.filter((season) => found.has(season));
};

/** 같은 주에 여러 번 참여해도 한 주로 계산한다. */
export const computeMaxConsecutiveWeeks = (dates: readonly string[]): number => {
  const weeks = [...new Set(dates.map(getWeekIndex))].sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  weeks.forEach((week, index) => {
    run = index > 0 && week === weeks[index - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
};

/** 가장 길게 이어진 참여의 첫날과 마지막 날. 길이가 같으면 먼저 온 기간 */
export const getLongestStreak = (dates: readonly string[]): { from: string; to: string } | null => {
  let best: { from: string; to: string; weeks: number } | null = null;
  let from = '';
  let week = 0;
  let run = 0;
  for (const date of uniqueSorted(dates)) {
    const next = getWeekIndex(date);
    if (run === 0 || next > week + 1) {
      from = date;
      run = 1;
    } else if (next === week + 1) {
      run += 1;
    }
    week = next;
    if (!best || run > best.weeks || (run === best.weeks && best.from === from)) best = { from, to: date, weeks: run };
  }
  return best && { from: best.from, to: best.to };
};

export const countWeekday = (dates: readonly string[], day: number): number =>
  uniqueSorted(dates).filter((date) => getDayOfWeek(date) === day).length;

/** 가장 많이 달린 계절. 동률이면 봄→겨울 순으로 앞선 계절 */
export const getTopSeason = (dates: readonly string[]): { season: Season; count: number } | null => {
  let top: { season: Season; count: number } | null = null;
  for (const season of SEASON_ORDER) {
    const count = dates.filter((date) => getSeason(date) === season).length;
    if (count > 0 && (!top || count > top.count)) top = { season, count };
  }
  return top;
};

/** from 을 1일째로 센 to 까지의 일수 */
export const countDaysSince = (from: string, to: string): number =>
  toUtcDays(to) - toUtcDays(from) + 1;

export const daysInMonth = (year: number, month: number): number =>
  new Date(Date.UTC(year, month, 0)).getUTCDate();

export const formatDateKo = (date: string): string => {
  const [, month, day] = date.split('-').map(Number);
  return `${month}월 ${day}일`;
};

export const formatFullDateKo = (date: string): string =>
  `${date.slice(0, 4)}년 ${formatDateKo(date)}`;

export const pad2 = (value: number): string => String(value).padStart(2, '0');

export const toDateString = (year: number, month: number, day: number): string =>
  `${year}-${pad2(month)}-${pad2(day)}`;
