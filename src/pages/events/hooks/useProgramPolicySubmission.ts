import { useEffect, useRef, useState } from 'react';

import { getApiErrorMessage, isApiError } from '@/api/core';
import type { PendingProgramPolicies, ProgramPolicySubmission } from '@/api/types';

type Submission = {
  load?: () => Promise<PendingProgramPolicies>;
  submit: (responses: ProgramPolicySubmission[]) => Promise<unknown>;
  onError: (error: unknown, fallback: string) => void;
};

const isPolicyConflict = (error: unknown) =>
  isApiError(error) && error.status === 409 && error.errorCode === '2214';

export const useProgramPolicySubmission = () => {
  const activeSubmission = useRef<Submission | null>(null);
  const busy = useRef(false);
  const revision = useRef(0);
  const [isBusy, setIsBusy] = useState(false);
  const [cancelCount, setCancelCount] = useState(0);
  const [sheet, setSheet] = useState<{
    policies: PendingProgramPolicies;
    wasUpdated: boolean;
    revision: number;
  } | null>(null);

  useEffect(() => () => {
    activeSubmission.current = null;
    busy.current = false;
  }, []);

  const setBusy = (value: boolean) => {
    busy.current = value;
    setIsBusy(value);
  };

  const finish = (submission: Submission) => {
    if (activeSubmission.current !== submission) return;

    activeSubmission.current = null;
    setBusy(false);
    setSheet(null);
  };

  const submit = async (
    submission: Submission,
    responses: ProgramPolicySubmission[],
  ) => {
    setBusy(true);

    try {
      await submission.submit(responses);
      finish(submission);
    } catch (error) {
      if (activeSubmission.current !== submission) return;

      if (isPolicyConflict(error) && submission.load) {
        try {
          const policies = await submission.load();

          if (activeSubmission.current !== submission) return;

          if (policies.items.length > 0) {
            setSheet({ policies, wasUpdated: true, revision: ++revision.current });
            setBusy(false);
            return;
          }

          finish(submission);
          submission.onError(
            undefined,
            '참여 안내가 변경됐어요. 제출 버튼을 다시 눌러주세요.',
          );
        } catch (loadError) {
          if (activeSubmission.current !== submission) return;

          finish(submission);
          submission.onError(loadError, '최신 참여 안내를 불러오지 못했어요.');
        }

        return;
      }

      finish(submission);
      submission.onError(error, '제출하지 못했어요. 다시 시도해주세요.');
    }
  };

  const start = async (submission: Submission) => {
    if (activeSubmission.current) return;

    activeSubmission.current = submission;
    setBusy(true);

    try {
      const policies = await submission.load?.();

      if (activeSubmission.current !== submission) return;

      if (policies?.items.length) {
        setSheet({ policies, wasUpdated: false, revision: ++revision.current });
        setBusy(false);
        return;
      }
    } catch (error) {
      if (activeSubmission.current !== submission) return;

      finish(submission);
      submission.onError(error, '참여 안내를 불러오지 못했어요.');
      return;
    }

    await submit(submission, []);
  };

  const confirm = (responses: ProgramPolicySubmission[]) => {
    if (activeSubmission.current && !busy.current) {
      void submit(activeSubmission.current, responses);
    }
  };

  const close = () => {
    if (activeSubmission.current && !busy.current) {
      finish(activeSubmission.current);
      setCancelCount((previous) => previous + 1);
    }
  };

  return {
    start,
    confirm,
    close,
    sheet,
    isBusy,
    isLocked: isBusy || sheet !== null,
    cancelCount,
  };
};

export const alertProgramSubmissionError = (error: unknown, fallback: string) => {
  window.alert(getApiErrorMessage(error, fallback));
};
