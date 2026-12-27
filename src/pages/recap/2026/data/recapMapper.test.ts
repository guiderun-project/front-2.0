import { describe, expect, it } from 'vitest';

import type { RecapMemberResponse, RecapSummaryResponse } from '@/api/types';

import { pickNonParticipant, pickParticipant } from '../logic/select';
import { deriveStats } from '../logic/stats';
import { toGlobalStats, toMember } from './recapMapper';

const SUMMARY: RecapSummaryResponse = {
  year: 2026,
  asOf: '2026-12-28T09:12:40',
  events: [
    { date: '2026-01-03', type: 'TRAINING', nonOrganizerAttendeeCount: 13 },
    { date: '2026-01-06', type: 'TRAINING', nonOrganizerAttendeeCount: 0 },
    { date: '2026-01-10', type: 'TRAINING', nonOrganizerAttendeeCount: 1 },
    { date: '2026-03-15', type: 'COMPETITION', nonOrganizerAttendeeCount: 24 },
    { date: '2026-12-16', type: 'TRAINING', nonOrganizerAttendeeCount: 0 },
  ],
  participantCount: 272,
  matchingCount: 1364,
  matchedRunnerCount: 262,
  memberCount: 811,
  joinedThisYearCount: 299,
};

const RECORD: RecapMemberResponse = {
  year: 2026,
  asOf: '2026-12-28T09:12:41',
  name: '재석',
  type: 'GUIDE',
  joinedAt: '2024-03-07',
  isHistoryUnknown: false,
  attendanceRank: 27,
  typeParticipantCount: 199,
  attendances: [
    { eventId: 12, date: '2023-04-08', startTime: '09:00', type: 'TRAINING', isOrganizer: false },
    { eventId: 120, date: '2025-04-12', startTime: '09:00', type: 'TRAINING', isOrganizer: false },
    { eventId: 150, date: '2025-10-19', startTime: '08:00', type: 'COMPETITION', isOrganizer: false },
    { eventId: 290, date: '2026-01-08', startTime: '19:30', type: 'TRAINING', isOrganizer: true },
    { eventId: 300, date: '2026-02-04', startTime: '17:00', type: 'TRAINING', isOrganizer: false },
    { eventId: 345, date: '2026-03-15', startTime: '08:00', type: 'COMPETITION', isOrganizer: false },
    { eventId: 360, date: '2026-04-04', startTime: '16:59', type: 'TRAINING', isOrganizer: false },
  ],
  partners: [
    {
      partnerId: 'partner-old',
      name: '김서연',
      events: [
        { eventId: 120, date: '2025-04-12', type: 'TRAINING', isPartnerFirstRun: true },
        { eventId: 345, date: '2026-03-15', type: 'COMPETITION', isPartnerFirstRun: false },
        { eventId: 360, date: '2026-04-04', type: 'TRAINING', isPartnerFirstRun: false },
      ],
    },
    {
      partnerId: 'partner-past-only',
      name: '이도현',
      events: [{ eventId: 150, date: '2025-10-19', type: 'COMPETITION', isPartnerFirstRun: false }],
    },
    {
      partnerId: 'partner-new',
      name: null,
      events: [{ eventId: 290, date: '2026-01-08', type: 'TRAINING', isPartnerFirstRun: true }],
    },
  ],
};

describe('내 기록 변환', () => {
  it('생애 기록에서 올해 출석과 이력 값을 나눈다', () => {
    const member = toMember(RECORD);

    expect(member).toMatchObject({
      name: '재석',
      role: 'guide',
      joinedAt: '2024-03-07',
      firstDate: '2023-04-08',
      firstRaceDate: '2025-10-19',
      activeYears: [2023, 2025, 2026],
      lastYearCount: 2,
      lifetimeCount: 7,
      lifetimePartners: 3,
      attendanceRank: 27,
      typeParticipantCount: 199,
    });
    expect(member.attendance).toEqual([
      { date: '2026-01-08', kind: 'training', evening: true },
      { date: '2026-02-04', kind: 'training', evening: true },
      { date: '2026-03-15', kind: 'race', evening: false },
      { date: '2026-04-04', kind: 'training', evening: false },
    ]);
  });

  it('올해 함께 달린 파트너만 남기고 올해 기록으로 센다', () => {
    expect(toMember(RECORD).partners).toEqual([
      { id: 'partner-old', name: '김서연', training: 1, race: 1, newThisYear: false, firstRunWithMe: false },
      { id: 'partner-new', name: null, training: 1, race: 0, newThisYear: true, firstRunWithMe: true },
    ]);
  });

  it('시각장애 러너와 파트너가 없는 회원', () => {
    const member = toMember({ ...RECORD, type: 'VI', partners: [] });

    expect(member.role).toBe('vi');
    expect(member.partners).toEqual([]);
    expect(member.lifetimePartners).toBe(0);
  });

  it('예전 이력을 확인할 수 없으면 첫 참여일을 비운다', () => {
    const member = toMember({ ...RECORD, isHistoryUnknown: true });
    const stats = deriveStats(member, '2026-12-31');

    expect(member).toMatchObject({ firstDate: null, firstRaceDate: null, lifetimeCount: 7 });
    expect(stats).toMatchObject({ firstThisYear: false, firstRaceThisYear: false, y: 0 });
  });

  it('이력을 확인할 수 없고 출석이 없으면 생애 횟수를 알 수 없다', () => {
    const unknown = toMember({ ...RECORD, isHistoryUnknown: true, attendanceRank: null, attendances: [], partners: [] });
    const known = toMember({ ...RECORD, attendanceRank: null, attendances: [], partners: [] });

    expect(unknown.lifetimeCount).toBeNull();
    expect(known.lifetimeCount).toBe(0);
    expect(pickNonParticipant(deriveStats(unknown, '2026-12-31'))).toBe('F05');
    expect(pickNonParticipant(deriveStats(known, '2026-12-31'))).toBe('F03');
  });

  it('올해 출석이 없고 지난 기록이 있으면 지난 시즌 러너다', () => {
    const member = toMember({
      ...RECORD,
      attendanceRank: null,
      attendances: RECORD.attendances.filter(({ date }) => date < '2026-01-01'),
      partners: RECORD.partners
        .map((partner) => ({ ...partner, events: partner.events.filter(({ date }) => date < '2026-01-01') }))
        .filter(({ events }) => events.length > 0),
    });
    const stats = deriveStats(member, '2026-12-31');

    expect(stats.a).toBe(0);
    expect(member.partners).toEqual([]);
    expect(member.lifetimePartners).toBe(2);
    expect(pickNonParticipant(stats)).toBe('F04');
  });

  it('그해가 지난 뒤 가입한 회원도 일수와 연차를 계산한다', () => {
    const member = toMember({
      ...RECORD,
      joinedAt: '2027-02-01',
      attendanceRank: null,
      attendances: [],
      partners: [],
    });
    const stats = deriveStats(member, '2027-03-01');

    expect(stats).toMatchObject({ a: 0, y: 0, fday: 0, sday: 29, joinedThisYear: false });
    expect(pickNonParticipant(stats)).toBe('F03');
  });

  it('변환한 기록으로 카드를 고른다', () => {
    const global = toGlobalStats(SUMMARY, false);
    const stats = deriveStats(toMember(RECORD), '2026-12-31');

    expect(pickParticipant(stats, global)).toEqual({ d01: 'A10', d02: 'B05', d03: 'C06', d04: 'C02' });
  });
});

describe('전체 기록 변환', () => {
  it('주최자 말고 출석이 있는 모임만 열린 모임으로 센다', () => {
    const global = toGlobalStats(SUMMARY, false);

    expect(global.eventCount).toBe(3);
    expect(global.monthlyMeetings).toEqual([2, 0, 1, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  });

  it('합계는 그대로 옮기고 충족률 표는 비워 둔다', () => {
    expect(toGlobalStats(SUMMARY, true)).toMatchObject({
      participantCount: 272,
      matchingCount: 1364,
      matchedRunnerCount: 262,
      memberCount: 811,
      joinedThisYearCount: 299,
      hasRecruitingEvent: true,
      cardRates: { vi: {}, guide: {} },
    });
    expect(toGlobalStats(SUMMARY, false).hasRecruitingEvent).toBe(false);
  });
});
