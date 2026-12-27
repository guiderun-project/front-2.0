import { isAxiosError } from 'axios';
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQueryClient } from '@tanstack/react-query';
import styled from '@emotion/styled';
import { useForm, useFormState, useWatch } from 'react-hook-form';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';

import { ANALYTICS_EVENT, isApiError, trackEvent } from '@/api/core';
import { programQueryKeys } from '@/api/queryKeys';
import { api } from '@/api/services';
import type { EventType } from '@/api/types';
import { BottomSheet, Button, HiddenText, PageLayout } from '@/components';
import { useAuth } from '@/contexts';
import { APP_PATH } from '@/router/path';
import { formatDateSrLabel } from '@/utils';

import { ProgramPolicySheet } from '../components/ProgramPolicySheet';
import { alertProgramSubmissionError, useProgramPolicySubmission } from '../hooks/useProgramPolicySubmission';
import { EventForm } from '../form/EventForm';
import { EVENT_FORM_MODES } from '../form/constants';
import {
  createEventFormSchema,
  type EventFormValues,
} from '../form/schema';
import { useStatusAnnouncement } from '../form/useStatusAnnouncement';
import {
  addHoursToTime,
  createDefaultEventFormValues,
  formatTimeValueSrLabel,
  getCurrentTimeValue,
  getEventTypeFromQueryValue,
  getQueryValueFromEventType,
  getTodayDateValue,
  isValidDateValue,
  isValidTimeValue,
} from '../form/utils';
import { useEventCreateMutation } from './useEventCreateMutation';

export const EventNewPage = (): ReactElement => {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const isInitialEntryRef = useRef(location.key === 'default');
  const [searchParams, setSearchParams] = useSearchParams();
  const [isBackConfirmOpen, setIsBackConfirmOpen] = useState(false);
  const [createdDate] = useState(() => getTodayDateValue());
  const [createdTime] = useState(() => getCurrentTimeValue());
  const eventType = getEventTypeFromQueryValue(searchParams.get('type'));
  const fallbackEventType: EventType = eventType ?? 'TRAINING';
  const formSchema = useMemo(
    () =>
      createEventFormSchema(fallbackEventType, {
        minimumEventDateTime: {
          date: createdDate,
          time: createdTime,
        },
      }),
    [createdDate, createdTime, fallbackEventType],
  );
  const form = useForm<EventFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: createDefaultEventFormValues(fallbackEventType, {
      eventDate: '',
    }),
    mode: 'onChange',
  });
  const date = useWatch({ control: form.control, name: 'date' });
  const startTime = useWatch({ control: form.control, name: 'startTime' });
  const { dirtyFields, isDirty, touchedFields } = useFormState({
    control: form.control,
  });
  const { createEvent } = useEventCreateMutation({ eventType });
  const programSubmission = useProgramPolicySubmission();
  // 시각적으로는 옆 필드 값이 바뀌는 것이 보이지만 스크린리더에는 전달되지
  // 않으므로, 자동 변경 사실을 상시 마운트 status 리전으로 안내한다.
  const { announce, announcedMessage } = useStatusAnnouncement();
  const hasSelectedEventTypeRef = useRef(eventType !== null);

  useEffect(() => {
    form.reset(
      createDefaultEventFormValues(fallbackEventType, {
        eventDate: '',
      }),
    );
  }, [fallbackEventType, form]);

  // 유형 선택 바텀시트가 사라질 때 포커스를 갖던 버튼도 함께 언마운트되어
  // 포커스가 body 로 떨어지므로, 폼 제목(h1)으로 포커스를 옮겨 선택 결과와
  // 현재 위치가 즉시 낭독되게 한다. (쿼리스트링으로 바로 진입한 경우는 최초
  // 로드 낭독 흐름을 방해하지 않도록 건너뛴다)
  useEffect(() => {
    if (!eventType) {
      hasSelectedEventTypeRef.current = false;
      return;
    }

    if (hasSelectedEventTypeRef.current) {
      return;
    }

    hasSelectedEventTypeRef.current = true;

    // 바텀시트 언마운트 시 react-aria 의 포커스 복원이 끝난 뒤에 실행되도록
    // 두 프레임 지연한다.
    let innerFrameId: number | undefined;
    const frameId = window.requestAnimationFrame(() => {
      innerFrameId = window.requestAnimationFrame(() => {
        const heading = document.querySelector<HTMLElement>('main h1');

        if (!heading) {
          return;
        }

        heading.setAttribute('tabindex', '-1');
        heading.focus();
      });
    });

    return () => {
      window.cancelAnimationFrame(frameId);

      if (innerFrameId !== undefined) {
        window.cancelAnimationFrame(innerFrameId);
      }
    };
  }, [eventType]);

  useEffect(() => {
    if (
      isValidDateValue(date) &&
      date >= createdDate &&
      !dirtyFields.recruitEndDate &&
      !touchedFields.recruitEndDate
    ) {
      const isChanged = form.getValues('recruitEndDate') !== date;

      form.setValue('recruitEndDate', date, {
        shouldDirty: false,
        shouldTouch: false,
        shouldValidate: false,
      });

      if (isChanged) {
        announce(
          `모집 마감일이 모임 일시와 같은 ${formatDateSrLabel(date)}로 자동 설정됐어요.`,
        );
      }
    }
  }, [
    announce,
    createdDate,
    date,
    dirtyFields.recruitEndDate,
    form,
    touchedFields.recruitEndDate,
  ]);

  useEffect(() => {
    if (
      isValidTimeValue(startTime) &&
      !dirtyFields.endTime &&
      !touchedFields.endTime
    ) {
      const nextEndTime = addHoursToTime(startTime, 2);
      const isChanged = form.getValues('endTime') !== nextEndTime;

      form.setValue('endTime', nextEndTime, {
        shouldDirty: false,
        shouldTouch: false,
        shouldValidate: false,
      });

      if (isChanged) {
        announce(
          `종료 시간이 ${formatTimeValueSrLabel(nextEndTime)}으로 자동 설정됐어요.`,
        );
      }
    }
  }, [
    announce,
    dirtyFields.endTime,
    form,
    startTime,
    touchedFields.endTime,
  ]);

  const handleSelectEventType = (nextEventType: EventType) => {
    trackEvent(ANALYTICS_EVENT.EVENT_TYPE_SELECTED, {
      eventType: nextEventType,
    });
    setSearchParams(
      { type: getQueryValueFromEventType(nextEventType) },
      { replace: true },
    );
  };

  const navigateBackToHome = () => {
    if (!isInitialEntryRef.current) {
      navigate(-1);
      return;
    }

    navigate(APP_PATH.HOME, { replace: true });
  };

  const handleCloseTypeSheet = () => {
    navigateBackToHome();
  };

  const handleBack = () => {
    if (isDirty) {
      setIsBackConfirmOpen(true);
      return;
    }

    navigateBackToHome();
  };

  const handleCancelBack = () => {
    setIsBackConfirmOpen(false);
  };

  const handleConfirmBack = () => {
    navigateBackToHome();
  };

  const [capacityError, setCapacityError] = useState<{ field?: string; message: string }>();

  const handleSubmit = (values: EventFormValues) => {
    const { programId } = values;
    void programSubmission.start({
      load: programId === null ? undefined : () => api.program.pendingGet(programId),
      submit: (responses) => createEvent({ values, responses }),
      onError: (error, fallback) => {
        if (isApiError(error) && (error.errorCode === '2216' || error.errorCode === '2217')) {
          const response = isAxiosError<{ field?: string }>(error.cause)
            ? error.cause.response?.data : undefined;
          setCapacityError({ field: response?.field, message: error.message });
          return;
        }
        if (programId !== null && isApiError(error) &&
            (error.status === 403 || error.errorCode === '2215')) {
          form.resetField('programId');
          void queryClient.invalidateQueries({
            queryKey: programQueryKeys.manageable(user?.userId),
          });
        }
        alertProgramSubmissionError(error, fallback);
      },
    });
  };

  if (!eventType) {
    return (
      <PageLayout background="bg.subtle">
        <BottomSheet
          heading={{
            title: '어떤 러닝 모임를 만드시나요?',
            description: '만들려는 모임이 무엇인지 선택해주세요',
          }}
          open
          onClose={handleCloseTypeSheet}
        >
          <TypeActionGroup>
            <Button
              fullWidth
              level="secondary"
              size="l"
              type="button"
              onClick={() => handleSelectEventType('COMPETITION')}
            >
              대회
            </Button>
            <Button
              fullWidth
              size="l"
              type="button"
              onClick={() => handleSelectEventType('TRAINING')}
            >
              훈련
            </Button>
          </TypeActionGroup>
        </BottomSheet>
      </PageLayout>
    );
  }

  return (
    <PageLayout background="bg.subtle">
      <EventForm
        confirmOpen={isBackConfirmOpen}
        eventType={eventType}
        capacityError={capacityError}
        onCapacityApply={() => setCapacityError(undefined)}
        form={form}
        isSubmitting={programSubmission.isLocked}
        minEventDate={createdDate}
        mode={EVENT_FORM_MODES.CREATE}
        submitCancelCount={programSubmission.cancelCount}
        showProgramField
        onBack={handleBack}
        onCancelBack={handleCancelBack}
        onConfirmBack={handleConfirmBack}
        onSubmit={handleSubmit}
      />
      {programSubmission.sheet && (
        <ProgramPolicySheet
          key={programSubmission.sheet.revision}
          policies={programSubmission.sheet.policies}
          wasUpdated={programSubmission.sheet.wasUpdated}
          isSubmitting={programSubmission.isBusy}
          submitLabel="모임 만들기"
          onClose={programSubmission.close}
          onSubmit={programSubmission.confirm}
        />
      )}
      {/* 종료 시간·모집 마감일 자동 변경 안내용 상시 마운트 라이브 리전. */}
      <HiddenText role="status">{announcedMessage}</HiddenText>
    </PageLayout>
  );
};

const TypeActionGroup = styled.div(({ theme }) => ({
  display: 'grid',
  gap: theme.spacing.md,
  padding: `${theme.spacing.lg} ${theme.spacing['2xl']} ${theme.spacing['2xl']}`,
}));
