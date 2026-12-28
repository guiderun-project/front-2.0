import { buildCard } from '../config/cards';
import { THRESHOLDS } from '../config/thresholds';
import type { CardId, RecapGlobalStats, Role, RunnerCard } from '../types';
import type { Stats } from './stats';

type Rule = [CardId, (s: Stats, g: RecapGlobalStats) => boolean];

const limit = (s: Stats) => THRESHOLDS[s.member.role];

const first = (rules: Rule[], s: Stats, g: RecapGlobalStats, excluded?: CardId | null): CardId | null =>
  rules.find(([id, test]) => id !== excluded && test(s, g))?.[0] ?? null;

const isTopTenPercent = ({ member }: Stats) =>
  member.attendanceRank !== null && member.attendanceRank <= Math.ceil(member.typeParticipantCount * 0.1);

/** D01. 위에서 처음 충족하는 후보를 발급한다. */
const PARTICIPATION: Rule[] = [
  ['A00', (s) => s.member.typeParticipantCount >= 2 && s.member.attendanceRank === 1],
  ['A01', (s) => s.a >= 10 && isTopTenPercent(s)],
  ['A02', (s) => s.r >= limit(s).race],
  ['A03', (s) => s.t >= limit(s).training],
  ['A04', (s) => s.firstRaceThisYear],
  ['A08', (s) => s.allEvening],
  ['A09', (s) => s.secondGap !== null && s.secondGap >= 1 && s.secondGap <= 30],
  ['A07', (s) => s.firstThisYear],
  ['A10', (s) => s.member.lastYearCount >= 1],
  ['A05', (s) => s.a >= 2],
  ['A06', (s) => s.a === 1],
];

/** D02 */
const PATTERN: Rule[] = [
  ['B01', (s) => s.w >= limit(s).weeks],
  ['B02', (s) => s.weekday.unique && s.weekday.count >= 8 && s.weekday.count / s.a >= 0.5],
  ['B03', (s) => s.sc === 4],
  ['B04', (s) => s.topSeasons.length === 1 && s.seasons[s.topSeasons[0]] >= 3 && s.seasons[s.topSeasons[0]] / s.a >= 0.6],
  ['B05', (s) => s.h >= 2],
  ['B06', (s) => s.h === 1],
];

const isNewRunnerMate = (s: Stats) => s.f >= limit(s).firstRun;
const isDuo = (s: Stats) => s.duo !== null;
const isBuddy = (s: Stats) => s.c >= limit(s).buddy;

/** D03. P 를 확인할 수 없으면 F05 로 대신한다. */
const RELATION: Rule[] = [
  ['F05', (s) => s.p === null],
  ['C01', isNewRunnerMate],
  ['C02', isDuo],
  ['C03', (s) => s.n >= limit(s).newPartners && s.n / (s.p ?? 1) >= 0.8],
  ['C04', (s) => (s.p ?? 0) >= limit(s).partners],
  ['C05', isBuddy],
  // 앞의 관계 카드에 해당하지 않는 파트너 2명 이상은 모두 여기서 받는다.
  ['C06', (s) => (s.p ?? 0) >= 2],
  ['C07', (s) => s.p === 1],
  ['C08', (s) => s.p === 0],
];

/** D04. 처음 충족하는 1개만 더한다. */
const PERIOD: Rule[] = [
  ['E01', (s) => s.y >= 4 && [2024, 2025, 2026].every((year) => s.member.activeYears.includes(year))],
  ['E02', (s) => s.joinedThisYear && s.firstThisYear && (s.a >= 10 || s.w >= 5)],
  ['C02', isDuo],
  ['C01', isNewRunnerMate],
  ['C05', isBuddy],
];

export type Picks = {
  d01: CardId;
  d02: CardId;
  d03: CardId;
  d04: CardId | null;
};

export const pickParticipant = (s: Stats, g: RecapGlobalStats): Picks => {
  const d04 = first(PERIOD, s, g);
  return {
    d01: first(PARTICIPATION, s, g) ?? 'A06',
    d02: first(PATTERN, s, g) ?? 'B06',
    // D04 가 관계 후보를 쓰면 D03 은 그 후보를 빼고 다시 고른다.
    d03: first(RELATION, s, g, d04) ?? 'C08',
    d04,
  };
};

/** 미참여자 카드 1장. 이력 불명 → 과거 참여 → 올해 가입 → 이전 가입 */
export const pickNonParticipant = (s: Stats): CardId => {
  if (s.member.lifetimeCount === null) return 'F05';
  if (s.member.lifetimeCount > 0) return 'F04';
  return s.joinedThisYear ? 'F06' : 'F03';
};

const SPECIAL = new Set<CardId>(['A00', 'A01', 'A02', 'A03', 'A04', 'A07', 'A08', 'A09', 'A10', 'B01', 'B02', 'B03', 'B04', 'C01', 'C02', 'C03', 'C04', 'C05', 'E01', 'E02']);

/**
 * 특별 조건 카드 중 충족률이 가장 낮은 카드. 동률은 특별한 인연 → 관계 → 패턴 → 참여 → 기간,
 * 해당하는 카드가 없으면 D01 카드.
 */
const pickRepresentative = ({ d01, d02, d03, d04 }: Picks, rates: RecapGlobalStats['cardRates'][Role]): CardId => {
  const special = d04?.startsWith('C') ? d04 : null;
  const period = d04?.startsWith('E') ? d04 : null;
  const ordered = [special, d03, d02, d01, period].filter((id): id is CardId => id !== null && SPECIAL.has(id));
  const rate = (id: CardId) => rates[id] ?? 1;
  return ordered.reduce<CardId | null>((best, id) => (best === null || rate(id) < rate(best) ? id : best), null) ?? d01;
};

/** 발급 카드. 대표 카드가 맨 앞에 온다. 참여자는 3~4장, 미참여자는 1장. */
export const issueCards = (s: Stats, g: RecapGlobalStats): RunnerCard[] => {
  if (s.a === 0) return [buildCard(pickNonParticipant(s), s, g, true)];
  const picks = pickParticipant(s, g);
  const representative = pickRepresentative(picks, g.cardRates[s.member.role]);
  const ids = [picks.d01, picks.d02, picks.d03, picks.d04].filter((id): id is CardId => id !== null);
  return [representative, ...ids.filter((id) => id !== representative)].map((id, index) =>
    buildCard(id, s, g, index === 0),
  );
};
