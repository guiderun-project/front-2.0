import type { RecruitStatus } from '@/api/types';
import type { ButtonLevel } from '@/components';

export type EventDetailCtaButtonAction =
  | 'apply'
  | 'cancelApplication'
  | 'editApplication'
  | 'match'
  | 'attendance'
  | 'disabled';

export type EventDetailCtaButtonConfig = {
  action: EventDetailCtaButtonAction;
  label: string;
  level?: ButtonLevel;
  disabled?: boolean;
};

export type EventDetailCtaNoticeConfig = {
  action: 'notice';
  label: string;
};

export type EventDetailCtaConfig =
  | EventDetailCtaButtonConfig
  | EventDetailCtaNoticeConfig;

type EventDetailCtaParams = {
  isEventOrganizer: boolean;
  isEventDateStarted: boolean;
  isApplied: boolean;
  recruitStatus: RecruitStatus;
  displayRecruitStatus?: RecruitStatus;
};

const EVENT_UPCOMING_DISABLED_BUTTON = {
  action: 'disabled',
  disabled: true,
  label: '이벤트가 곧 열릴 예정이에요',
} satisfies EventDetailCtaButtonConfig;

const EVENT_CLOSED_NOTICE = {
  action: 'notice',
  label: '모임 신청이 마감되었어요',
} satisfies EventDetailCtaNoticeConfig;

const EVENT_UPCOMING_NOTICE = {
  action: 'notice',
  label: '모임이 곧 열릴 예정이에요',
} satisfies EventDetailCtaNoticeConfig;

const EVENT_DATE_STARTED_MANAGEMENT_BUTTONS = [
  {
    action: 'match',
    label: '매칭수정',
    level: 'secondary',
  },
  {
    action: 'attendance',
    label: '출석하기',
  },
] satisfies EventDetailCtaButtonConfig[];

export const getEventDetailCtaButtonConfigs = ({
  isEventOrganizer,
  isEventDateStarted,
  isApplied,
  recruitStatus,
  displayRecruitStatus,
}: EventDetailCtaParams): EventDetailCtaConfig[] => {
  if (isEventOrganizer) {
    return getManagementCtaButtonConfigs({
      isEventDateStarted,
      recruitStatus,
    });
  }

  return getParticipantCtaButtonConfigs({
    isApplied,
    recruitStatus: isApplied && displayRecruitStatus !== 'RECRUIT_END'
      ? recruitStatus
      : displayRecruitStatus ?? recruitStatus,
  });
};

type ManagementCtaParams = Pick<
  EventDetailCtaParams,
  'isEventDateStarted' | 'recruitStatus'
>;

const getManagementCtaButtonConfigs = ({
  isEventDateStarted,
  recruitStatus,
}: ManagementCtaParams): EventDetailCtaButtonConfig[] => {
  if (isEventDateStarted) {
    return EVENT_DATE_STARTED_MANAGEMENT_BUTTONS;
  }

  switch (recruitStatus) {
    case 'RECRUIT_OPEN':
      return [{ action: 'match', label: '매칭하기' }];
    case 'RECRUIT_CLOSE':
    case 'RECRUIT_END':
      return EVENT_DATE_STARTED_MANAGEMENT_BUTTONS;
    case 'RECRUIT_UPCOMING':
      return [EVENT_UPCOMING_DISABLED_BUTTON];
  }
};

const EVENT_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export const getEventDateStartTimestamp = (eventDate: string): number | null => {
  const match = EVENT_DATE_PATTERN.exec(eventDate);

  if (!match) {
    return null;
  }

  const [, year, month, date] = match;
  const eventDateStart = new Date(
    Number(year),
    Number(month) - 1,
    Number(date),
    0,
    0,
    0,
    0,
  );

  return eventDateStart.getTime();
};

export const hasEventDateStarted = (
  eventDate: string,
  currentTime: number,
): boolean => {
  const eventDateStartTimestamp = getEventDateStartTimestamp(eventDate);

  return (
    eventDateStartTimestamp !== null &&
    currentTime >= eventDateStartTimestamp
  );
};

const getParticipantCtaButtonConfigs = ({
  isApplied,
  recruitStatus,
}: Omit<
  EventDetailCtaParams,
  'isEventOrganizer' | 'isEventDateStarted'
>): EventDetailCtaConfig[] => {
  switch (recruitStatus) {
    case 'RECRUIT_OPEN':
      if (isApplied) {
        return [
          {
            action: 'cancelApplication',
            label: '신청취소',
            level: 'secondary',
          },
          {
            action: 'editApplication',
            label: '신청서 수정하기',
          },
        ];
      }

      return [{ action: 'apply', label: '참여 신청하기' }];
    case 'RECRUIT_CLOSE':
      return [EVENT_CLOSED_NOTICE];
    case 'RECRUIT_UPCOMING':
      return [EVENT_UPCOMING_NOTICE];
    case 'RECRUIT_END':
      return [{ action: 'notice', label: '종료된 모임이에요' }];
  }
};
