import { HttpResponse } from 'msw';

import type { EventApplicantCounts, EventCapacity, UserType } from '@/api/types';

import { getAppliedForms, getParticipantSummary, type MockEvent, type MockUser } from './fixtures';

export const getMockCapacity = (event: MockEvent): EventCapacity => {
  const capacity = event.capacity ?? { mode: 'UNLIMITED' };
  return capacity.mode === 'BY_TYPE' ? { ...capacity, total: capacity.vi + capacity.guide } : capacity;
};

export const isMockCapacityFull = (event: MockEvent, type?: UserType) => {
  const capacity = getMockCapacity(event);
  if (capacity.mode === 'UNLIMITED') return false;
  const counts = getParticipantSummary(getAppliedForms(event.eventId));
  if (capacity.mode === 'TOTAL') return counts.totalCount >= capacity.total;

  const viFull = counts.viCount >= capacity.vi;
  const guideFull = counts.guideCount >= capacity.guide;
  return type === 'VI' ? viFull : type === 'GUIDE' ? guideFull : viFull && guideFull;
};

export const getMockRecruitDisplayStatus = (event: MockEvent, viewer?: MockUser) =>
  event.recruitStatus === 'RECRUIT_OPEN' &&
  isMockCapacityFull(event, viewer?.userId === event.organizerId || viewer?.role === 'ADMIN' ? undefined : viewer?.type)
    ? 'RECRUIT_CLOSE' : event.recruitStatus;

export const validateMockCapacity = (value: unknown, applicantCounts?: EventApplicantCounts) => {
  if (value === undefined) return;
  const invalid = (field: string, message: string) => HttpResponse.json(
    { errorCode: '2216', field, message }, { status: 400 },
  );
  if (!value || typeof value !== 'object' || !('mode' in value)) {
    return invalid('capacity.mode', '정원 제한 방식을 선택해 주세요.');
  }
  const fields = value.mode === 'UNLIMITED' ? [] : value.mode === 'TOTAL' ? ['total']
    : value.mode === 'BY_TYPE' ? ['vi', 'guide'] : undefined;
  if (!fields) return invalid('capacity.mode', '정원 제한 방식을 선택해 주세요.');
  const limits = value as Record<string, unknown>;
  const extraField = Object.keys(value).find((key) => key !== 'mode' && !fields.includes(key));
  if (extraField) return invalid(`capacity.${extraField}`, '선택한 제한 방식에 사용할 수 없는 값이에요.');
  const minByField = { total: applicantCounts?.totalCount, vi: applicantCounts?.viCount, guide: applicantCounts?.guideCount };
  for (const key of fields) {
    const amount = limits[key];
    if (typeof amount !== 'number' || !Number.isInteger(amount) || amount < 1 || amount > 2_147_483_647) {
      return invalid(`capacity.${key}`, '정원은 1명 이상의 정수로 입력해 주세요.');
    }
    const currentCount = minByField[key as keyof typeof minByField] ?? 0;
    if (amount < currentCount) return HttpResponse.json({
      errorCode: '2217', field: `capacity.${key}`, currentCount, applicantCounts,
      message: `현재 ${currentCount}명이 신청했어요. ${currentCount}명 이상으로 설정해 주세요.`,
    }, { status: 409 });
  }
  if (value.mode === 'BY_TYPE' && Number(limits.vi) + Number(limits.guide) > 2_147_483_647) {
    return invalid('capacity', '전체 정원은 2147483647명 이하여야 해요.');
  }
};
