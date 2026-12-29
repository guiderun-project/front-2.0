import { useEffect, useId, useRef, useState } from 'react';

import styled from '@emotion/styled';
import { useQuery } from '@tanstack/react-query';
import { Controller, type UseFormReturn } from 'react-hook-form';

import { programQueryKeys } from '@/api/queryKeys';
import { api } from '@/api/services';
import type { EventProgramSummary } from '@/api/types';
import { Button, HiddenText, Select, Text } from '@/components';
import { useAuth } from '@/contexts';

import type { EventFormValues } from '../schema';

const UNASSIGNED_PROGRAM = 'unassigned';
const LOAD_ERROR_MESSAGE = '선택할 수 있는 프로그램을 불러오지 못했어요.';

export const EventProgramField = ({
  form,
  currentProgram,
  disabled,
}: {
  form: UseFormReturn<EventFormValues>;
  currentProgram?: EventProgramSummary | null;
  disabled: boolean;
}) => {
  const { user } = useAuth();
  const errorId = useId();
  const retryButton = useRef<HTMLButtonElement>(null);
  const selectTrigger = useRef<HTMLButtonElement | null>(null);
  const emptyNotice = useRef<HTMLParagraphElement>(null);
  const shouldFocusRetryResult = useRef(false);
  const [hasRetried, setHasRetried] = useState(false);
  const [announcedError, setAnnouncedError] = useState('');
  const programs = useQuery({
    queryKey: programQueryKeys.manageable(user?.userId),
    queryFn: api.program.manageableGet,
    enabled: user !== null,
  });
  const { isFetching } = programs;
  const isRetrying = hasRetried && isFetching && programs.data === undefined;
  const showsLoadError = programs.isError || isRetrying;

  useEffect(() => {
    const frameId = window.requestAnimationFrame(() => {
      setAnnouncedError(showsLoadError ? LOAD_ERROR_MESSAGE : '');
    });

    return () => {
      window.cancelAnimationFrame(frameId);
    };
  }, [showsLoadError]);

  useEffect(() => {
    if (isFetching || !shouldFocusRetryResult.current) return;

    shouldFocusRetryResult.current = false;
    (retryButton.current ?? selectTrigger.current ?? emptyNotice.current)?.focus();
  }, [isFetching]);

  const retry = () => {
    shouldFocusRetryResult.current = true;
    setHasRetried(true);
    void programs.refetch();
  };

  const items = programs.data?.items ?? [];
  const options = [
    { value: UNASSIGNED_PROGRAM, label: '지정 안 함' },
    ...items.map((item) => ({ value: String(item.programId), label: item.name })),
  ];

  if (currentProgram && !items.some((item) => item.programId === currentProgram.id)) {
    options.push({ value: String(currentProgram.id), label: currentProgram.name });
  }

  return (
    <>
      <HiddenText role="status">{announcedError}</HiddenText>
      {showsLoadError ? (
        <div>
          <Text as="p" aria-hidden={true} color="text.secondary" font="body-m-m" id={errorId}>
            {LOAD_ERROR_MESSAGE}
          </Text>
          <Button
            ref={retryButton}
            aria-describedby={errorId}
            level="secondary"
            size="s"
            type="button"
            disabled={disabled || isFetching}
            onClick={retry}
          >
            다시 불러오기
          </Button>
        </div>
      ) : items.length > 0 ? (
        <Controller
          control={form.control}
          name="programId"
          render={({ field }) => (
            <Select
              disabled={disabled}
              label="프로그램"
              options={options}
              sheetTitle="프로그램 선택"
              triggerRef={(node) => {
                field.ref(node);
                selectTrigger.current = node;
              }}
              value={field.value === null ? UNASSIGNED_PROGRAM : String(field.value)}
              onChange={(value) => field.onChange(value === UNASSIGNED_PROGRAM ? null : Number(value))}
            />
          )}
        />
      ) : hasRetried ? (
        <EmptyNotice ref={emptyNotice} tabIndex={-1}>
          선택할 수 있는 프로그램이 없어요.
        </EmptyNotice>
      ) : null}
    </>
  );
};

const EmptyNotice = styled.p(({ theme }) => ({
  ...theme.typography['body-m-m'],
  margin: 0,
  color: theme.color.text.secondary,
}));
