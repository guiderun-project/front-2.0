import { getDayOfWeek } from '../logic/dates';
import type { RecapData } from '../types';
import { MOCK_GLOBAL_STATS, RACE_DATES, buildMember, on, type MemberSpec } from './mockBuilder';

export type ScenarioId =
  | 'veteran' | 'duo' | 'newcomer' | 'race' | 'first-race' | 'evening' | 'again' | 'first-season'
  | 'continuing' | 'top' | 'crew' | 'once' | 'unknown' | 'summer' | 'all-season' | 'long-name'
  | 'np-past' | 'np-new' | 'np-old' | 'np-unknown' | 'guest' | 'restricted';

export type Scenario = {
  id: ScenarioId;
  label: string;
  /** 판정 결과로 기대하는 카드 */
  description: string;
  build: () => RecapData;
};

const RACES = new Set(RACE_DATES);
const training = (date: string) => !RACES.has(date);
const SAT = 6;
const WED = 3;
const THU = 4;

const member = (id: ScenarioId, label: string, description: string, spec: () => MemberSpec): Scenario => ({
  id,
  label,
  description,
  build: () => ({ global: MOCK_GLOBAL_STATS, session: { kind: 'member', user: buildMember(spec()) } }),
});

export const SCENARIOS: readonly Scenario[] = [
  member('veteran', '장기 활동 (기본)', '재석 · 124회 · A01 B01 C01 E01', () => ({
    name: '재석',
    seed: 7,
    dates: { seed: 7, target: 124, allow: training, include: RACE_DATES.slice(2, 8), weeksOff: [20, 41] },
    partners: { count: 32, newThisYear: 23, firstRun: 7, top: 12, repeat: 11, topRace: 2 },
    firstDate: '2023-04-08',
    lastYearCount: 96,
    firstRaceDate: '2023-10-15',
    lifetimeCount: 342,
    lifetimePartners: 88,
    attendanceRank: 3,
  })),
  member('duo', '환상의 호흡', 'D04 관계 장표 C02 · 4장', () => ({
    name: '소민',
    seed: 11,
    dates: { seed: 11, target: 18, allow: (d) => getDayOfWeek(d) === SAT, include: RACE_DATES.slice(4, 6) },
    partners: { count: 9, newThisYear: 3, top: 7, repeat: 4, topRace: 2 },
    firstDate: '2024-05-11',
    lastYearCount: 12,
  })),
  member('newcomer', '올해의 발견', '올해 가입 12회 · A03 B01 C03 E02', () => ({
    name: '하윤',
    seed: 3,
    dates: [3, 4, 5].flatMap((m) => [0, 1, 2, 3].map((n) => on(m, SAT, n))),
    partners: { count: 6, newThisYear: 6 },
  })),
  member('race', '대회 중심', '대회 5회 · A02 · 3장', () => ({
    name: '지호',
    seed: 13,
    dates: [...RACE_DATES.slice(2, 7), on(3, SAT, 0), on(4, SAT, 1), on(5, THU, 0), on(6, SAT, 2), on(7, WED, 1)],
    partners: { count: 6, newThisYear: 2, top: 2, repeat: 2 },
    firstDate: '2025-04-05',
    lastYearCount: 5,
    firstRaceDate: '2025-05-18',
  })),
  member('first-race', '첫 대회', 'A04 B06 C07 · 3장', () => ({
    name: '예린',
    seed: 23,
    dates: [RACE_DATES[9]],
    partners: { count: 1 },
    firstDate: '2025-06-13',
    firstRaceDate: RACE_DATES[9],
    activeYears: [2025, 2026],
  })),
  member('evening', '저녁 모임', 'A08 · 올빼미 러너', () => ({
    name: '도윤',
    seed: 5,
    dates: [on(4, WED, 0), on(4, THU, 2), on(5, WED, 3), on(9, THU, 1), on(10, WED, 0)],
    partners: { count: 3, newThisYear: 1, top: 2, repeat: 1 },
    firstDate: '2024-09-04',
  })),
  member('again', '곧 다시 온 신규', 'A09 B06 C06 · 3장', () => ({
    name: '서윤',
    seed: 21,
    dates: [on(11, SAT, 0), on(11, SAT, 2)],
    partners: { count: 2, newThisYear: 2 },
  })),
  member('first-season', '루키의 등장', 'A07 B05 C06 · 3장', () => ({
    name: '지안',
    seed: 9,
    dates: [on(4, SAT, 0), on(6, SAT, 0), on(9, SAT, 1)],
    partners: { count: 3, newThisYear: 3 },
  })),
  member('continuing', '지난해에 이어', 'A10 B04 C07 C05 · 4장', () => ({
    name: '나래',
    seed: 17,
    dates: [on(10, SAT, 0), on(10, SAT, 1), on(10, SAT, 3), on(10, THU, 0)],
    partners: { count: 1, top: 4 },
    firstDate: '2025-03-07',
    lastYearCount: 6,
  })),
  member('top', '올해 참여 1위', 'A00', () => ({
    name: '은우',
    seed: 31,
    role: 'vi',
    dates: { seed: 31, target: 142 },
    partners: { count: 25, newThisYear: 8, firstRun: 2, top: 9, repeat: 12 },
    firstDate: '2022-03-12',
    lastYearCount: 101,
    attendanceRank: 1,
  })),
  member('crew', 'GrP의 비타민', 'A05 B04 C04 C01 · 4장', () => ({
    name: '채원',
    seed: 19,
    dates: [on(5, SAT, 0), on(5, SAT, 1), on(5, THU, 1), on(5, SAT, 3), RACE_DATES[5], RACE_DATES[6]],
    partners: { count: 5, newThisYear: 3, firstRun: 3 },
    firstDate: '2024-04-06',
    activeYears: [2024, 2026],
    firstRaceDate: '2024-10-20',
  })),
  member('once', '특별 게스트', 'A06 B06 C08 · 3장', () => ({
    name: '민재',
    seed: 1,
    dates: [on(8, SAT, 1)],
    firstDate: '2024-08-10',
    activeYears: [2024, 2026],
  })),
  member('unknown', '파트너 집계 누락', 'A05 B06 F05 · 3장', () => ({
    name: '수아',
    seed: 2,
    dates: [on(9, SAT, 0), on(9, SAT, 2)],
    partners: null,
    firstDate: '2024-03-16',
    activeYears: [2024, 2026],
  })),
  member('summer', '한여름', 'B04 · 여름 집중', () => ({
    name: '시우',
    seed: 29,
    dates: [on(6, SAT, 0), on(6, THU, 2), on(7, SAT, 1), on(7, WED, 3), on(8, SAT, 3), on(3, SAT, 1)],
    partners: { count: 4, newThisYear: 1, top: 3, repeat: 2 },
    firstDate: '2025-07-12',
    lastYearCount: 4,
  })),
  member('all-season', '사계절', 'B03 · 4계절', () => ({
    name: '하준',
    seed: 37,
    dates: [on(1, SAT, 1), on(3, THU, 0), on(5, SAT, 2), on(7, WED, 0), on(10, SAT, 1), on(12, SAT, 0)],
    partners: { count: 7, newThisYear: 2, top: 2, repeat: 2 },
    firstDate: '2025-01-17',
    lastYearCount: 9,
  })),
  member('long-name', '긴 이름 · 세 자리', '줄바꿈 확인용', () => ({
    name: '김가이드러너프로젝트',
    seed: 41,
    dates: { seed: 41, target: 138 },
    partners: { count: 60, newThisYear: 40, firstRun: 10, top: 14, repeat: 20, topRace: 4 },
    firstDate: '2023-05-13',
    lastYearCount: 120,
    attendanceRank: 2,
  })),
  member('np-past', '미참여 · 과거 참여', 'F04', () => ({
    name: '현우',
    seed: 43,
    dates: [],
    firstDate: '2024-05-11',
    activeYears: [2024, 2025],
    lifetimeCount: 3,
    lifetimePartners: 4,
  })),
  member('np-new', '미참여 · 올해 가입', 'F06', () => ({ name: '소율', seed: 47, dates: [], joinedAt: '2026-09-19' })),
  member('np-old', '미참여 · 이전 가입', 'F03', () => ({ name: '건우', seed: 53, dates: [], joinedAt: '2024-11-02' })),
  member('np-unknown', '미참여 · 이력 불명', 'F05', () => ({
    name: '하린',
    seed: 59,
    dates: [],
    joinedAt: '2024-06-22',
    lifetimeCount: null,
  })),
  {
    id: 'guest',
    label: '비로그인',
    description: '전체 기록과 로그인 안내',
    build: () => ({ global: MOCK_GLOBAL_STATS, session: { kind: 'guest' } }),
  },
  {
    id: 'restricted',
    label: '승인 대기·거절',
    description: '전체 기록과 가입 승인 안내',
    build: () => ({ global: MOCK_GLOBAL_STATS, session: { kind: 'restricted' } }),
  },
];

export const getScenario = (id: ScenarioId): Scenario =>
  SCENARIOS.find((scenario) => scenario.id === id) ?? SCENARIOS[0];
