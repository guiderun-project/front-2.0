import type { ReactElement } from 'react';

import styled from '@emotion/styled';
import { useFeatureFlagEnabled } from '@posthog/react';
import { Link } from 'react-router-dom';

import { ANALYTICS_EVENT, isPostHogEnabled, trackEvent } from '@/api/core';
import { RECAP_HOME_BANNER_STATE } from '@/pages/recap/2026/analytics';
import { APP_PATH } from '@/router/path';

import recapBannerImage from '@/pages/home/assets/recap-2026-banner.webp';

const RECAP_ENTRY_FEATURE_FLAG = 'recap-2026-entry';
const RECAP_ENTRY_ALT =
  '2026년, 나는 어떤 러너였을까? 가이드런 돌아보고 나만의 러너 카드를 받아요';

const useRecapEntryEnabled = (): boolean => {
  const isFlagEnabled = useFeatureFlagEnabled(RECAP_ENTRY_FEATURE_FLAG, false);

  if (!isPostHogEnabled()) {
    return import.meta.env.DEV;
  }

  return isFlagEnabled === true;
};

export const HomeRecapEntry = (): ReactElement | null => {
  const isEnabled = useRecapEntryEnabled();

  if (!isEnabled) {
    return null;
  }

  return (
    <Wrapper>
      <EntryLink
        state={RECAP_HOME_BANNER_STATE}
        to={APP_PATH.RECAP_2026}
        onClick={() => trackEvent(ANALYTICS_EVENT.RECAP_ENTRY_CLICKED)}
      >
        <BannerImage alt={RECAP_ENTRY_ALT} src={recapBannerImage} />
      </EntryLink>
    </Wrapper>
  );
};

const Wrapper = styled.div(({ theme }) => ({
  paddingBlock: theme.spacing['2xl'],
}));

const EntryLink = styled(Link)(({ theme }) => ({
  display: 'block',
  aspectRatio: '335 / 140',
  overflow: 'hidden',
  borderRadius: theme.radius.lg,

  '&:focus-visible': {
    outline: `2px solid ${theme.color.border.focused}`,
    outlineOffset: theme.spacing.xs,
  },
}));

const BannerImage = styled.img({
  display: 'block',
  width: '100%',
  height: '100%',
  objectFit: 'cover',
});
