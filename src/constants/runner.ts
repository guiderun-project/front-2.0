import type { RunningGroup, UserType } from '@/api/types';
import type { TimeValue } from '@/components';

export const RUNNER_TYPE = {
  VI: 'VI',
  GUIDE: 'GUIDE',
} as const satisfies Record<string, UserType>;

export const RUNNER_TYPE_LABELS: Record<UserType, string> = {
  VI: '시각장애러너',
  GUIDE: '가이드러너',
};

/** 러닝 그룹은 실제로 A~E만 사용한다 (P 그룹 미사용). */
export type RunnerRecordGroup = Exclude<RunningGroup, 'P'>;

export const TRAINING_RECORD_LABELS: Record<
  UserType,
  Record<RunnerRecordGroup, string>
> = {
  VI: {
    A: '~50분',
    B: '51~56분',
    C: '57~65분',
    D: '66분~',
    E: '기록 없음',
  },
  GUIDE: {
    A: '~45분',
    B: '46~52분',
    C: '53~59분',
    D: '60분~',
    E: '기록 없음',
  },
};

/**
 * 러닝 그룹 구간의 스크린리더 전용 라벨.
 * 시각 라벨(TRAINING_RECORD_LABELS)의 물결표(~)는 VoiceOver/TalkBack 기본
 * 구두점 설정에서 생략되어 "~50분"이 "50분"처럼 들리고 이하/이상 의미가
 * 사라지므로, aria-label/HiddenText 용으로 범위를 풀어 쓴 라벨을 병행 제공한다.
 *
 * @example
 * `${group} ${TRAINING_RECORD_SR_LABELS.VI[group]}` // 'A 50분 이하'
 */
export const TRAINING_RECORD_SR_LABELS: Record<
  UserType,
  Record<RunnerRecordGroup, string>
> = {
  VI: {
    A: '50분 이하',
    B: '51분에서 56분',
    C: '57분에서 65분',
    D: '66분 이상',
    E: '기록 없음',
  },
  GUIDE: {
    A: '45분 이하',
    B: '46분에서 52분',
    C: '53분에서 59분',
    D: '60분 이상',
    E: '기록 없음',
  },
};

// 시/분/초 중 하나라도 입력되어 있으면 10KM 기록이 있다고 본다.
const hasRunningRecord = (record: TimeValue): boolean =>
  record.hours !== '' || record.minutes !== '' || record.seconds !== '';

type RunningRecordErrors =
  | { errorText: string; segmentErrors?: never }
  | { errorText?: never; segmentErrors: Partial<Record<keyof TimeValue, string>> };

const getRecordSegmentError = (
  value: string,
  label: string,
  maximum: number,
): string | undefined => {
  if (value === '') {
    return `${label} 칸을 입력해주세요. 0인 경우에는 숫자 0을 입력해주세요.`;
  }

  if (!/^\d{1,2}$/.test(value) || Number(value) > maximum) {
    return `${label} 칸에 0에서 ${maximum} 사이의 숫자를 입력해주세요.`;
  }
};

export const getRunningRecordErrors = (
  record: TimeValue,
): RunningRecordErrors | undefined => {
  if (!hasRunningRecord(record)) {
    return { errorText: '10km 기록의 시, 분, 초를 각각 입력해주세요.' };
  }

  const segmentErrors = {
    hours: getRecordSegmentError(record.hours, '시', 99),
    minutes: getRecordSegmentError(record.minutes, '분', 59),
    seconds: getRecordSegmentError(record.seconds, '초', 59),
  };

  if (Object.values(segmentErrors).some(Boolean)) {
    return { segmentErrors };
  }
};

// 검증을 통과한 10KM 기록을 API의 두 자리 시:분:초 형식으로 변환한다.
export const formatRunningRecord = (record: TimeValue): string =>
  [record.hours, record.minutes, record.seconds]
    .map((value) => value.padStart(2, '0'))
    .join(':');

// TRAINING_RECORD_LABELS(10KM 기록 구간) 기준 그룹 상한(분, 이하 포함). 초과 시 D, 기록 없음은 E.
const RUNNING_GROUP_MAX_MINUTES: Record<
  UserType,
  ReadonlyArray<{ group: RunnerRecordGroup; maxMinutes: number }>
> = {
  VI: [
    { group: 'A', maxMinutes: 50 },
    { group: 'B', maxMinutes: 56 },
    { group: 'C', maxMinutes: 65 },
  ],
  GUIDE: [
    { group: 'A', maxMinutes: 45 },
    { group: 'B', maxMinutes: 52 },
    { group: 'C', maxMinutes: 59 },
  ],
};

// 10KM 러닝기록(시:분:초)을 러닝 그룹(A~E)으로 환산한다. 기록이 없거나 0이면 E(기록 없음).
const deriveRunningGroup = (
  record: TimeValue,
  type: UserType,
): RunnerRecordGroup => {
  const hours = Number(record.hours) || 0;
  const minutes = Number(record.minutes) || 0;
  const totalMinutes = hours * 60 + minutes;

  if (totalMinutes <= 0) {
    return 'E';
  }

  const found = RUNNING_GROUP_MAX_MINUTES[type].find(
    ({ maxMinutes }) => totalMinutes <= maxMinutes,
  );

  return found?.group ?? 'D';
};

// 시·분·초를 모두 유효하게 입력한 기록만 그룹으로 환산한다.
export const deriveRunningGroupIfComplete = (
  record: TimeValue,
  type: UserType,
): RunnerRecordGroup | null =>
  getRunningRecordErrors(record) ? null : deriveRunningGroup(record, type);
