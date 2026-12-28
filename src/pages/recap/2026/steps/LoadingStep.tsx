import styled from '@emotion/styled';
import type { ReactElement } from 'react';

import { RunningPair } from '../components/RunningPair';
import { Headline, Lead, PrimaryButton, StepContent, StepFooter } from '../components/ui';
import { RECAP_COLOR, RECAP_FONT } from '../palette';

type LoadingStepProps = {
  status: 'loading' | 'error';
  onRetry: () => void;
};

export const LoadingStep = ({ status, onRetry }: LoadingStepProps): ReactElement => (
  <>
    <Centered>
      <RunningPair animated={status === 'loading'} />
      {status === 'loading' ? (
        <>
          <Headline data-step-heading="" tabIndex={-1}>
            우리의 2026년을
            <br />
            모으고 있어요
          </Headline>
          <Dots aria-hidden="true">
            <i />
            <i />
            <i />
          </Dots>
          <Lead role="status">활동 기록을 불러오는 중이에요.</Lead>
        </>
      ) : (
        <>
          <Headline data-step-heading="" tabIndex={-1}>
            기록을 불러오지 못했어요
          </Headline>
          <Lead role="alert">잠시 후 다시 시도해 주세요. 내 기록은 그대로 안전해요.</Lead>
        </>
      )}
    </Centered>
    {status === 'error' && (
      <StepFooter>
        <PrimaryButton onClick={onRetry} type="button">
          다시 시도하기
        </PrimaryButton>
      </StepFooter>
    )}
  </>
);

const Centered = styled(StepContent)({
  justifyContent: 'safe center',
});

const Dots = styled.div(({ theme }) => ({
  display: 'flex',
  gap: theme.spacing.md,
  '& i': {
    width: theme.pxToRem(10),
    height: theme.pxToRem(10),
    background: RECAP_COLOR.navy,
    animation: 'recap-dot 1s steps(2) infinite',
    fontFamily: RECAP_FONT,
  },
  '& i:nth-of-type(2)': { animationDelay: '0.2s' },
  '& i:nth-of-type(3)': { animationDelay: '0.4s' },
  '@keyframes recap-dot': { '0%, 100%': { opacity: 0.25 }, '50%': { opacity: 1 } },
  '@media (prefers-reduced-motion: reduce)': { '& i': { animation: 'none' } },
}));
