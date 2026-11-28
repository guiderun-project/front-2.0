import { useMemo, useRef, useState, type ReactElement } from 'react';

import styled from '@emotion/styled';
import { useMutation, useQueryClient } from '@tanstack/react-query';

import { getApiErrorMessage } from '@/api/core';
import { api } from '@/api/services';
import type { EventCategory, EventType, RunningGroup, UserType } from '@/api/types';
import {
  BottomSheet,
  Button,
  HiddenText,
  SelectCheckList,
  Text,
  useToast,
  type SelectOptions,
} from '@/components';
import { useAnnouncedMessage } from '@/hooks/useAnnouncedMessage';

import type { EventVisibleRunningGroup } from '../constants';
import { eventDetailQueryKeys } from '../queryKeys';
import {
  getEventGroupNoun,
  getEventGroupOptions,
  type EventGroupNoun,
} from '../utils';

const EMPTY_SELECTION_MESSAGES: Record<EventGroupNoun, string> = {
  코스: '바꿀 코스를 골라 주세요.',
  그룹: '바꿀 그룹을 골라 주세요.',
  팀: '바꿀 팀을 골라 주세요.',
};

type OrganizerGroupSheetProps = {
  currentGroup: RunningGroup | null;
  eventCategory: EventCategory;
  eventId: number;
  eventType: EventType;
  open: boolean;
  userType: UserType;
  onClose: () => void;
};

export const OrganizerGroupSheet = ({
  currentGroup,
  eventCategory,
  eventId,
  eventType,
  open,
  userType,
  onClose,
}: OrganizerGroupSheetProps): ReactElement => {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const listRef = useRef<HTMLDivElement>(null);
  const [pendingGroup, setPendingGroup] =
    useState<EventVisibleRunningGroup | null>(null);
  const [emptySelectionAttempt, setEmptySelectionAttempt] = useState(0);
  const noun = getEventGroupNoun({ eventCategory, eventType });
  const options = useMemo<SelectOptions<EventVisibleRunningGroup>>(
    () =>
      getEventGroupOptions({ eventCategory, eventType }, userType).map(
        (option) => {
          if (option.value !== currentGroup) {
            return option;
          }

          const optionSrLabel =
            option.srLabel ??
            [option.label, option.description].filter(Boolean).join(', ');

          return {
            ...option,
            badge: '현재',
            srLabel: `${optionSrLabel}, 현재 ${noun}`,
          };
        },
      ),
    [currentGroup, eventCategory, eventType, noun, userType],
  );
  const currentOptionValue = options.find(
    (option) => option.value === currentGroup,
  )?.value;
  const selectedGroup = pendingGroup ?? currentOptionValue;
  const emptySelectionMessage =
    emptySelectionAttempt > 0 && selectedGroup === undefined
      ? EMPTY_SELECTION_MESSAGES[noun]
      : '';
  const announcedEmptySelectionMessage = useAnnouncedMessage(
    emptySelectionMessage,
    emptySelectionAttempt,
  );

  const resetSelection = () => {
    setPendingGroup(null);
    setEmptySelectionAttempt(0);
  };

  const changeGroupMutation = useMutation({
    mutationFn: (group: EventVisibleRunningGroup) =>
      api.event.organizerGroupPatch({ eventId, body: { group } }),
    onSuccess: async () => {
      void queryClient.invalidateQueries({
        queryKey: eventDetailQueryKeys.applicants(eventId),
      });
      void queryClient.invalidateQueries({
        queryKey: eventDetailQueryKeys.matchingStatus(eventId),
      });
      await queryClient.invalidateQueries({
        queryKey: eventDetailQueryKeys.detailRoot(eventId),
      });
      resetSelection();
      onClose();
      showToast({
        type: 'success',
        icon: 'check-lined',
        content: `${noun} 변경이 완료됐어요.`,
      });
    },
    onError: (error) => {
      showToast({
        type: 'error',
        icon: 'alert-circle-filled',
        content: getApiErrorMessage(error, `${noun} 변경에 실패했어요.`),
      });
    },
  });
  const isSubmitting = changeGroupMutation.isPending;

  const handleClose = () => {
    if (isSubmitting) {
      return;
    }

    resetSelection();
    onClose();
  };

  const handleSubmit = () => {
    if (isSubmitting) {
      return;
    }

    if (selectedGroup === undefined) {
      setEmptySelectionAttempt((previous) => previous + 1);
      listRef.current
        ?.querySelector<HTMLButtonElement>('[role="radio"]:not(:disabled)')
        ?.focus();
      return;
    }

    if (selectedGroup === currentGroup) {
      handleClose();
      return;
    }

    changeGroupMutation.mutate(selectedGroup);
  };

  return (
    <BottomSheet
      footer={
        <Button
          disabled={isSubmitting}
          fullWidth
          size="l"
          type="button"
          onClick={handleSubmit}
        >
          변경하기
        </Button>
      }
      isBackdropCloseDisabled={isSubmitting}
      isEscapeCloseDisabled={isSubmitting}
      open={open}
      topBarTitle={`${noun} 변경`}
      onClose={handleClose}
    >
      <SheetContent ref={listRef}>
        <SelectCheckList
          ariaLabel={`${noun} 옵션`}
          options={options}
          value={selectedGroup}
          onChange={setPendingGroup}
        />
        {emptySelectionMessage ? (
          <EmptySelectionMessage
            aria-hidden={true}
            color="text.danger"
            font="detail-m-m"
          >
            {emptySelectionMessage}
          </EmptySelectionMessage>
        ) : null}
        <HiddenText role="alert">{announcedEmptySelectionMessage}</HiddenText>
      </SheetContent>
    </BottomSheet>
  );
};

const SheetContent = styled.div({
  display: 'grid',
  width: '100%',
});

const EmptySelectionMessage = styled(Text)(({ theme }) => ({
  padding: `${theme.spacing.none} ${theme.spacing['2xl']} ${theme.spacing.xl}`,
}));
