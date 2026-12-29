import { useEffect, useMemo, useState } from 'react';

import type { EventDetailResponse } from '@/api/types';
import type { ButtonGroupRatio } from '@/components';

import {
  useEventDetailCtaActionProps,
  type EventDetailCancelApplicationConfirm,
} from './useEventDetailCtaActionProps';
import {
  getEventDateStartTimestamp,
  getEventDetailCtaButtonConfigs,
  hasEventDateStarted,
  type EventDetailCtaButtonConfig,
  type EventDetailCtaConfig,
  type EventDetailCtaNoticeConfig,
} from '../utils/eventDetailCtaButtonConfigs';

type UseEventDetailCtaParams = {
  canAccessProtectedTabs: boolean;
  event: EventDetailResponse;
  isApplyPermissionChecking?: boolean;
  isEventOrganizer: boolean;
  onApply?: () => void;
  onRestrictedAccess: () => void;
};

type EventDetailCtaButton = EventDetailCtaButtonConfig & {
  onClick?: () => void;
};

type EventDetailCtaNotice = EventDetailCtaNoticeConfig;

type EventDetailCtaItem = EventDetailCtaButton | EventDetailCtaNotice;

type UseEventDetailCtaResult = {
  cancelApplicationConfirm: EventDetailCancelApplicationConfirm;
  ctaItems: EventDetailCtaItem[];
  isCancelApplicationPending: boolean;
  ratio?: ButtonGroupRatio;
};

const MAX_TIMEOUT_DELAY_MS = 2_147_483_647;

const isEventDetailCtaButtonConfig = (
  config: EventDetailCtaConfig,
): config is EventDetailCtaButtonConfig => config.action !== 'notice';

export const useEventDetailCta = ({
  canAccessProtectedTabs,
  event,
  isApplyPermissionChecking,
  isEventOrganizer,
  onApply,
  onRestrictedAccess,
}: UseEventDetailCtaParams): UseEventDetailCtaResult => {
  const eventId = event.eventId;
  const eventDate = event.schedule.date;
  const [currentTime, setCurrentTime] = useState(() => Date.now());
  const {
    cancelApplicationConfirm,
    getEventDetailCtaActionProps,
    isCancelApplicationPending,
  } = useEventDetailCtaActionProps({
    canAccessProtectedTabs,
    eventCategory: event.eventCategory,
    eventId,
    eventType: event.eventType,
    isApplyPermissionChecking,
    onApply,
    onRestrictedAccess,
  });
  const isEventDateStarted = hasEventDateStarted(eventDate, currentTime);

  useEffect(() => {
    const eventDateStartTimestamp = getEventDateStartTimestamp(eventDate);

    if (
      eventDateStartTimestamp === null ||
      currentTime >= eventDateStartTimestamp
    ) {
      return;
    }

    const delay = Math.min(
      eventDateStartTimestamp - currentTime,
      MAX_TIMEOUT_DELAY_MS,
    );
    const timeoutId = window.setTimeout(() => {
      setCurrentTime(Date.now());
    }, delay);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [currentTime, eventDate]);

  const buttonConfigs = useMemo(
    () =>
      getEventDetailCtaButtonConfigs({
        isEventOrganizer,
        isEventDateStarted,
        isApplied: event.viewer?.isApplied === true,
        recruitStatus: event.recruitStatus,
        displayRecruitStatus: event.displayRecruitStatus,
      }),
    [
      event.recruitStatus,
      event.displayRecruitStatus,
      event.viewer?.isApplied,
      isEventOrganizer,
      isEventDateStarted,
    ],
  );

  const ctaItems = buttonConfigs.map<EventDetailCtaItem>((config) => {
    if (!isEventDetailCtaButtonConfig(config)) {
      return config;
    }

    return {
      ...config,
      ...getEventDetailCtaActionProps(config),
    };
  });

  const buttonCount = ctaItems.filter(isEventDetailCtaButtonConfig).length;

  return {
    cancelApplicationConfirm,
    ctaItems,
    isCancelApplicationPending,
    ratio: buttonCount === 2 ? '35:65' : undefined,
  };
};
