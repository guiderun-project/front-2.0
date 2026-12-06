import type { RunningGroup, UserType } from '@/api/types';
import type { SelectOptions } from '@/components';
import {
  RUNNER_TYPE_LABELS,
  TRAINING_RECORD_LABELS,
  TRAINING_RECORD_SR_LABELS,
} from '@/constants';

export const EVENT_DETAIL_TABS = [
  { id: 'detail', label: '상세 내용' },
  { id: 'applicants', label: '신청자 명단' },
  { id: 'matching', label: '매칭현황' },
] as const;

export type EventVisibleRunningGroup = Extract<
  RunningGroup,
  'A' | 'B' | 'C' | 'D' | 'E'
>;
export type GroupTrainingRunningGroup = Extract<
  EventVisibleRunningGroup,
  'A' | 'B'
>;

export const EVENT_VISIBLE_RUNNING_GROUPS = [
  'A',
  'B',
  'C',
  'D',
  'E',
] as const satisfies readonly EventVisibleRunningGroup[];

export const COMPETITION_COURSE_LABELS: Record<EventVisibleRunningGroup, string> = {
  A: '풀코스',
  B: '30km 코스',
  C: '하프 코스',
  D: '10km 코스',
  E: '5km 코스',
};

export const GROUP_TRAINING_LABELS: Record<GroupTrainingRunningGroup, string> = {
  A: '마일리지 그룹',
  B: '기초 보강 그룹',
};

export const COMPETITION_COURSE_OPTIONS = EVENT_VISIBLE_RUNNING_GROUPS.map(
  (value) => ({
    value,
    label: COMPETITION_COURSE_LABELS[value],
  }),
);

export const GROUP_TRAINING_OPTIONS = [
  {
    value: 'A',
    label: GROUP_TRAINING_LABELS.A,
    description: '풀 마라톤 대비 마일리지 누적 중심',
  },
  {
    value: 'B',
    label: GROUP_TRAINING_LABELS.B,
    description: '기초, 보강 중심 훈련',
  },
] as const satisfies SelectOptions<GroupTrainingRunningGroup>;

export const createGeneralTrainingOptions = (
  userType: UserType,
): SelectOptions<EventVisibleRunningGroup> => {
  return EVENT_VISIBLE_RUNNING_GROUPS.map((value) => ({
    value,
    label: `${RUNNER_TYPE_LABELS[userType]} ${value} (${TRAINING_RECORD_LABELS[userType][value]})`,
    // 시각 라벨의 물결표 구간(~50분 등)은 스크린리더가 '이하/이상' 의미를
    // 살리지 못하므로 범위를 풀어 쓴 문장형 라벨로 낭독한다.
    srLabel: `${RUNNER_TYPE_LABELS[userType]} ${value}, 10km ${TRAINING_RECORD_SR_LABELS[userType][value]}`,
  }));
};
