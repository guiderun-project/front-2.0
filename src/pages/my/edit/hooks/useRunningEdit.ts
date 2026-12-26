import { useMemo, useState } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { api } from '@/api/services';
import type { UpdateRunningInfoRequest } from '@/api/types';
import type { TimeValue } from '@/components';
import { useAuth } from '@/contexts';
import {
  deriveRunningGroupIfComplete,
  formatRunningRecord,
  getRunningRecordErrors,
  type RunnerRecordGroup,
} from '@/constants';
import { useMyPage } from '@/pages/my/hooks/useMyPage';
import { myQueryKeys } from '@/pages/my/queryKeys';

export const HOPE_PREFS_MAX_LENGTH = 100;

const EMPTY_RECORD: TimeValue = { hours: '', minutes: '', seconds: '' };

/** 회원가입과 동일한 "HH:MM:SS" 10KM 기록 형식만 시:분:초로 역파싱한다. */
const DETAIL_RECORD_PATTERN = /^(\d{1,2}):(\d{1,2}):(\d{1,2})$/;

const parseDetailRecord = (detailRecord: string | null): TimeValue => {
  const match = detailRecord ? DETAIL_RECORD_PATTERN.exec(detailRecord) : null;

  if (!match) {
    return EMPTY_RECORD;
  }

  return { hours: match[1], minutes: match[2], seconds: match[3] };
};

type RunningEditFormValues = {
  recordDegree: RunnerRecordGroup;
  record: TimeValue;
  hopePrefs: string;
};

export const useRunningEdit = () => {
  const queryClient = useQueryClient();
  const { refreshUser, user } = useAuth();
  const { data } = useMyPage();
  const { runningInfo } = data;
  const userType = runningInfo.type;

  const initialValues = useMemo<RunningEditFormValues>(
    () => ({
      recordDegree: runningInfo.recordDegree as RunnerRecordGroup,
      record: parseDetailRecord(runningInfo.detailRecord),
      hopePrefs: runningInfo.hopePrefs ?? '',
    }),
    [runningInfo],
  );

  const [values, setValues] = useState<RunningEditFormValues>(initialValues);
  const [hasSubmitAttempted, setHasSubmitAttempted] = useState(false);

  const setField = <Key extends keyof RunningEditFormValues>(
    key: Key,
    value: RunningEditFormValues[Key],
  ) => {
    setValues((prev) => ({ ...prev, [key]: value }));
  };

  const isRecordDirty =
    values.record.hours !== initialValues.record.hours ||
    values.record.minutes !== initialValues.record.minutes ||
    values.record.seconds !== initialValues.record.seconds;

  const isDirty =
    values.recordDegree !== initialValues.recordDegree ||
    isRecordDirty ||
    values.hopePrefs !== initialValues.hopePrefs;

  const { isPending, mutateAsync } = useMutation({
    mutationFn: (body: UpdateRunningInfoRequest) => api.user.runningPatch(body),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: myQueryKeys.myPage(user?.userId),
        }),
        refreshUser(),
      ]);
    },
  });

  const recordErrors = getRunningRecordErrors(values.record);

  /**
   * 저장 시도 시점의 검증. 에러 노출을 켜고 유효 여부를 반환한다.
   * 오류 표시와 호출측 포커스 이동이 같은 이벤트에서 일어나야 하므로 동기 함수다.
   */
  const validate = (): boolean => {
    setHasSubmitAttempted(true);

    return !recordErrors;
  };

  /** 러닝 정보를 저장한다. 성공하면 true, 실패하면 false 를 반환한다. */
  const submit = async (): Promise<boolean> => {
    if (recordErrors || isPending) {
      return false;
    }

    try {
      await mutateAsync({
        recordDegree: values.recordDegree,
        detailRecord: formatRunningRecord(values.record),
        hopePrefs: values.hopePrefs.trim() || null,
      });

      return true;
    } catch {
      return false;
    }
  };

  return {
    values,
    userType,
    setRecordDegree: (value: RunnerRecordGroup) =>
      setField('recordDegree', value),
    // 시·분·초를 모두 입력하면 러닝 그룹을 기록에 맞춰 동기화한다.
    setRecord: (value: TimeValue) =>
      setValues((prev) => ({
        ...prev,
        record: value,
        recordDegree:
          deriveRunningGroupIfComplete(value, userType) ?? prev.recordDegree,
      })),
    setHopePrefs: (value: string) => setField('hopePrefs', value),
    recordErrors: hasSubmitAttempted ? recordErrors : undefined,
    isDirty,
    isSubmitting: isPending,
    validate,
    submit,
  };
};
