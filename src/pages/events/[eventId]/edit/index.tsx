import type { EventApplicantCounts } from '@/api/types';
import { isAxiosError } from 'axios';
import { useEffect, useMemo, useRef, useState, type ReactElement } from 'react';

import { useQueryClient } from '@tanstack/react-query';
import { zodResolver } from '@hookform/resolvers/zod';
import styled from '@emotion/styled';
import { useForm, useFormState, useWatch } from 'react-hook-form';
import { useLocation, useNavigate } from 'react-router-dom';

import { isApiError } from '@/api/core';
import { programQueryKeys } from '@/api/queryKeys';
import { api } from '@/api/services';
import {
  ConfirmPopup,
  CONFIRM_POPUP_VARIANT,
  HiddenText,
  PageLayout,
} from '@/components';
import { useAuth } from '@/contexts';
import { APP_PATH } from '@/router/path';
import { formatDateSrLabel } from '@/utils';

import { PageState } from '../components/PanelState';
import { useEventDetailRoute } from '../EventDetailRouteContext';
import { getEventPermissions } from '../utils/eventDetailPermissions';
import { eventDetailQueryKeys, getEventDetailViewerKey } from '../queryKeys';
import { ProgramPolicySheet } from '../../components/ProgramPolicySheet';
import { alertProgramSubmissionError, useProgramPolicySubmission } from '../../hooks/useProgramPolicySubmission';
import { EventForm } from '../../form/EventForm';
import { EVENT_FORM_MODES } from '../../form/constants';
import {
  createEventFormSchema,
  type EventFormValues,
} from '../../form/schema';
import { useStatusAnnouncement } from '../../form/useStatusAnnouncement';
import {
  addHoursToTime,
  createDefaultEventFormValues,
  createEventFormValuesFromDetail,
  formatTimeValueSrLabel,
  isValidDateValue,
  isValidTimeValue,
} from '../../form/utils';
import { useEventEditMutations } from './useEventEditMutations';

export const EventEditPage = (): ReactElement => {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const isInitialEntryRef = useRef(location.key === 'default');
  const { user } = useAuth();
  const { event, eventId, isValidEventId } = useEventDetailRoute();
  const [isBackConfirmOpen, setIsBackConfirmOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const initializedEventIdRef = useRef<number | null>(null);
  const previousDateRef = useRef<string | null>(null);
  const previousStartTimeRef = useRef<string | null>(null);
  const permissions = getEventPermissions({ event, user });
  const canManageEvent = permissions.canEdit;
  const programSubmission = useProgramPolicySubmission();
  const eventType = event.eventType;
  const formSchema = useMemo(
    () =>
      createEventFormSchema(eventType, {
        validateAdditionalQuestions: false,
      }),
    [eventType],
  );
  const form = useForm<EventFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: createDefaultEventFormValues(eventType),
    mode: 'onChange',
  });
  const date = useWatch({ control: form.control, name: 'date' });
  const startTime = useWatch({ control: form.control, name: 'startTime' });
  const { dirtyFields, isDirty, isValid, touchedFields } = useFormState({
    control: form.control,
  });
  const {
    deleteEvent,
    isDeletingEvent,
    updateEvent,
  } = useEventEditMutations({ event, eventId });
  // 시각적으로는 옆 필드 값이 바뀌는 것이 보이지만 스크린리더에는 전달되지
  // 않으므로, 자동 변경 사실을 상시 마운트 status 리전으로 안내한다.
  const { announce, announcedMessage } = useStatusAnnouncement();
  // role="status" 리전이 내용을 가진 채 마운트되면 iOS VoiceOver 가 낭독을
  // 자주 누락하므로, 빈 상태로 마운트한 뒤 다음 프레임에 메시지를 주입한다.
  // (match 페이지 MatchPageMessageContent 와 동일한 패턴)
  const [permissionDeniedMessage, setPermissionDeniedMessage] = useState('');

  useEffect(() => {
    if (canManageEvent) {
      return;
    }

    const frameId = window.requestAnimationFrame(() => {
      setPermissionDeniedMessage('모임 수정 권한이 없어요.');
    });

    return () => window.cancelAnimationFrame(frameId);
  }, [canManageEvent]);

  useEffect(() => {
    if (initializedEventIdRef.current === event.eventId) {
      return;
    }

    const nextValues = createEventFormValuesFromDetail(event);

    initializedEventIdRef.current = event.eventId;
    previousDateRef.current = nextValues.date;
    previousStartTimeRef.current = nextValues.startTime;
    form.reset(nextValues);
    void form.trigger();
  }, [event, form]);

  useEffect(() => {
    // 상세 데이터로 reset한 직후에는 useWatch가 이전 렌더의 값을 돌려줄 수 있다.
    if (date !== form.getValues('date')) return;

    if (previousDateRef.current === null) {
      previousDateRef.current = date;
      return;
    }

    if (date === previousDateRef.current) {
      return;
    }

    previousDateRef.current = date;

    if (
      isValidDateValue(date) &&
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
    date,
    dirtyFields.recruitEndDate,
    form,
    touchedFields.recruitEndDate,
  ]);

  useEffect(() => {
    if (startTime !== form.getValues('startTime')) return;

    if (previousStartTimeRef.current === null) {
      previousStartTimeRef.current = startTime;
      return;
    }

    if (startTime === previousStartTimeRef.current) {
      return;
    }

    previousStartTimeRef.current = startTime;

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

  const navigateBackToDetail = () => {
    if (!isInitialEntryRef.current) {
      navigate(-1);
      return;
    }

    navigate(APP_PATH.EVENT_DETAIL(eventId), { replace: true });
  };

  const handleBack = () => {
    if (isDirty) {
      setIsBackConfirmOpen(true);
      return;
    }

    navigateBackToDetail();
  };

  const handleCancelBack = () => {
    setIsBackConfirmOpen(false);
  };

  const handleConfirmBack = () => {
    navigateBackToDetail();
  };

  const [capacityError, setCapacityError] = useState<{ field?: string; message: string }>();

  const handleSubmit = (values: EventFormValues) => {
    const initialProgramId = form.formState.defaultValues?.programId ?? null;
    const targetProgramId = values.programId;
    const changesProgram = permissions.canChangeProgram &&
      dirtyFields.programId &&
      targetProgramId !== initialProgramId;

    void programSubmission.start({
      load: changesProgram && targetProgramId !== null
        ? () => api.program.pendingGet(targetProgramId)
        : undefined,
      submit: (responses) => updateEvent({
        values,
        updateCapacity: form.getFieldState('capacity').isDirty,
        programChange: changesProgram ? {
          expectedProgramId: initialProgramId,
          targetProgramId,
          ...(responses.length ? { programPolicyResponses: responses } : {}),
        } : undefined,
      }),
      onError: (error, fallback) => {
        if (isApiError(error) && (error.errorCode === '2216' || error.errorCode === '2217')) {
          const response = isAxiosError<{ field?: string; applicantCounts?: EventApplicantCounts }>(error.cause)
            ? error.cause.response?.data : undefined;
          setCapacityError({ field: response?.field, message: error.message });
          if (response?.applicantCounts) {
            const detailKey = eventDetailQueryKeys.detail(eventId, getEventDetailViewerKey(user?.userId));
            queryClient.setQueryData<typeof event>(detailKey, (previous) => previous
              ? { ...previous, applicantCounts: response.applicantCounts }
              : previous);
          }
          return;
        }
        if (isApiError(error) && (error.status === 403 || error.errorCode === '2215')) {
          const detailKey = eventDetailQueryKeys.detail(eventId, getEventDetailViewerKey(user?.userId));
          void queryClient.invalidateQueries({ queryKey: detailKey }).then(() => {
            const latest = queryClient.getQueryData<typeof event>(detailKey);
            if (latest && (changesProgram || !latest.viewer?.permissions?.canChangeProgram)) {
              form.resetField('programId', { defaultValue: latest.viewer?.program?.id ?? null });
            }
          });
          void queryClient.invalidateQueries({ queryKey: programQueryKeys.manageable(user?.userId) });
        }
        alertProgramSubmissionError(error, fallback);
      },
    });
  };

  const handleDelete = () => {
    setIsDeleteConfirmOpen(true);
  };

  const handleCancelDelete = () => {
    if (isDeletingEvent) {
      return;
    }

    setIsDeleteConfirmOpen(false);
  };

  const handleConfirmDelete = () => {
    deleteEvent();
  };

  if (!isValidEventId) {
    return (
      <PageLayout background="bg.subtle">
        <PageState>모임 주소가 올바르지 않아요.</PageState>
      </PageLayout>
    );
  }

  if (!canManageEvent) {
    return (
      <PageLayout background="bg.subtle">
        {/* 상태 화면에도 헤딩 탐색 기준점을 제공한다. (시각 변화 없음) */}
        <VisuallyHiddenHeading>모임 수정</VisuallyHiddenHeading>
        <PageState role="status">{permissionDeniedMessage}</PageState>
      </PageLayout>
    );
  }

  return (
    <PageLayout background="bg.subtle">
      <EventForm
        applicantCounts={event.applicantCounts}
        confirmOpen={isBackConfirmOpen}
        eventType={event.eventType}
        capacityError={capacityError}
        onCapacityApply={() => setCapacityError(undefined)}
        form={form}
        isDeleting={isDeletingEvent}
        isSubmitting={programSubmission.isLocked}
        mode={EVENT_FORM_MODES.EDIT}
        submitDisabled={!isValid}
        submitCancelCount={programSubmission.cancelCount}
        onBack={handleBack}
        onCancelBack={handleCancelBack}
        onConfirmBack={handleConfirmBack}
        onDelete={permissions.canDelete ? handleDelete : undefined}
        showProgramField={permissions.canChangeProgram}
        currentProgram={event.viewer?.program}
        onSubmit={handleSubmit}
      />
      {programSubmission.sheet && (
        <ProgramPolicySheet
          key={programSubmission.sheet.revision}
          policies={programSubmission.sheet.policies}
          wasUpdated={programSubmission.sheet.wasUpdated}
          isSubmitting={programSubmission.isBusy}
          submitLabel="모임 수정하기"
          onClose={programSubmission.close}
          onSubmit={programSubmission.confirm}
        />
      )}
      <ConfirmPopup
        confirmLoading={isDeletingEvent}
        confirmText="삭제하기"
        description="삭제한 게시글은 다시 복구할 수 없어요"
        open={isDeleteConfirmOpen}
        title="모임 게시글을 삭제할까요?"
        variant={CONFIRM_POPUP_VARIANT.DANGER}
        onCancel={handleCancelDelete}
        onConfirm={handleConfirmDelete}
      />
      {/* 종료 시간·모집 마감일 자동 변경 안내용 상시 마운트 라이브 리전. */}
      <HiddenText role="status">{announcedMessage}</HiddenText>
    </PageLayout>
  );
};

// HiddenText 는 span 고정이라 헤딩으로 쓸 수 없어, 같은 visually-hidden
// 패턴을 가진 페이지 로컬 h1 을 둔다.
const VisuallyHiddenHeading = styled.h1({
  position: 'absolute',
  width: '1px',
  height: '1px',
  margin: '-1px',
  padding: 0,
  border: 0,
  overflow: 'hidden',
  clip: 'rect(0 0 0 0)',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
});
