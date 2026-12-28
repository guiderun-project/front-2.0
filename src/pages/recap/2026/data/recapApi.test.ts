import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '@/api/core/apiError';
import { api } from '@/api/services';
import type { RecapMemberResponse, RecapSummaryResponse } from '@/api/types';

import { fetchRecapData } from './recapApi';

vi.mock('@/api/services', () => ({
  api: {
    recap: { summaryGet: vi.fn(), myRecordGet: vi.fn() },
    event: { allGet: vi.fn() },
  },
}));

const SUMMARY: RecapSummaryResponse = {
  year: 2026,
  asOf: '2026-12-28T09:12:40',
  events: [{ date: '2026-01-03', type: 'TRAINING', nonOrganizerAttendeeCount: 13 }],
  participantCount: 272,
  matchingCount: 1364,
  matchedRunnerCount: 262,
  memberCount: 811,
  joinedThisYearCount: 299,
};

const NON_PARTICIPANT: RecapMemberResponse = {
  year: 2026,
  asOf: '2026-12-28T09:12:41',
  name: '소율',
  type: 'GUIDE',
  joinedAt: '2026-09-19',
  isHistoryUnknown: false,
  attendanceRank: null,
  typeParticipantCount: 199,
  attendances: [],
  partners: [],
};

const PARTICIPANT: RecapMemberResponse = {
  ...NON_PARTICIPANT,
  attendanceRank: 120,
  attendances: [{ eventId: 290, date: '2026-01-03', startTime: '09:00', type: 'TRAINING', isOrganizer: false }],
};

const eventList = (totalCount: number) => ({
  items: [],
  pagination: { page: 1, size: 10 as const, totalCount, totalPages: Math.ceil(totalCount / 10), hasNext: false },
});

const failure = (status: number) => new ApiError({ message: 'failed', kind: 'unknown', status });

describe('리캡 데이터 조회', () => {
  beforeEach(() => {
    vi.mocked(api.recap.summaryGet).mockReset().mockResolvedValue(SUMMARY);
    vi.mocked(api.recap.myRecordGet).mockReset().mockResolvedValue(PARTICIPANT);
    vi.mocked(api.event.allGet).mockReset().mockResolvedValue(eventList(0));
  });

  it('비로그인은 전체 기록만 받는다', async () => {
    const data = await fetchRecapData('guest');

    expect(data.session).toEqual({ kind: 'guest' });
    expect(data.global).toMatchObject({ eventCount: 1, participantCount: 272, hasRecruitingEvent: false });
    expect(api.recap.summaryGet).toHaveBeenCalledWith({ year: 2026 });
    expect(api.recap.myRecordGet).not.toHaveBeenCalled();
    expect(api.event.allGet).not.toHaveBeenCalled();
  });

  it('승인 전 회원은 내 기록을 부르지 않는다', async () => {
    const data = await fetchRecapData('restricted');

    expect(data.session).toEqual({ kind: 'restricted' });
    expect(api.recap.myRecordGet).not.toHaveBeenCalled();
  });

  it('참여자는 내 기록을 받고 모집 중인 모임을 찾지 않는다', async () => {
    const data = await fetchRecapData('member');

    expect(data.session).toMatchObject({ kind: 'member', user: { name: '소율', attendanceRank: 120 } });
    expect(api.recap.myRecordGet).toHaveBeenCalledWith({ year: 2026 });
    expect(api.event.allGet).not.toHaveBeenCalled();
  });

  it('미참여자는 모집 중인 모임이 있는지 함께 받는다', async () => {
    vi.mocked(api.recap.myRecordGet).mockResolvedValue(NON_PARTICIPANT);
    vi.mocked(api.event.allGet).mockResolvedValue(eventList(2));

    const data = await fetchRecapData('member');

    expect(data.global.hasRecruitingEvent).toBe(true);
    expect(api.event.allGet).toHaveBeenCalledWith({
      tab: 'UPCOMING',
      type: 'TOTAL',
      recruitStatus: 'RECRUIT_OPEN',
      page: 1,
    });
  });

  it('모집 중인 모임이 없거나 조회에 실패하면 안내하지 않는다', async () => {
    vi.mocked(api.recap.myRecordGet).mockResolvedValue(NON_PARTICIPANT);

    expect((await fetchRecapData('member')).global.hasRecruitingEvent).toBe(false);

    vi.mocked(api.event.allGet).mockRejectedValue(failure(500));

    expect((await fetchRecapData('member')).global.hasRecruitingEvent).toBe(false);
  });

  it('내 기록이 403이면 전체 기록만 보여 준다', async () => {
    vi.mocked(api.recap.myRecordGet).mockRejectedValue(failure(403));

    const data = await fetchRecapData('member');

    expect(data.session).toEqual({ kind: 'restricted' });
    expect(data.global.eventCount).toBe(1);
  });

  it('내 기록이 그 밖의 이유로 실패하면 오류다', async () => {
    vi.mocked(api.recap.myRecordGet).mockRejectedValue(failure(500));

    await expect(fetchRecapData('member')).rejects.toMatchObject({ status: 500 });
  });

  it('전체 기록 조회에 실패하면 오류다', async () => {
    vi.mocked(api.recap.summaryGet).mockRejectedValue(failure(500));

    await expect(fetchRecapData('guest')).rejects.toMatchObject({ status: 500 });
    await expect(fetchRecapData('member')).rejects.toMatchObject({ status: 500 });
  });
});
