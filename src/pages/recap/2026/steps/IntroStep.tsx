import styled from '@emotion/styled';
import type { ReactElement } from 'react';

import { PixelArt } from '../components/PixelArt';
import { PrimaryButton, SHORT_SCREEN, StepContent, StepFooter } from '../components/ui';
import { RECAP_COLOR } from '../palette';
import type { StepProps } from './types';

/** 이벤트 인트로: 작은 머리말, 큰 제목, 설명, 가운데 러너, 하단 버튼 순서의 가운데 정렬 화면 */
export const IntroStep = ({ onNext }: StepProps): ReactElement => (
  <>
    <StepContent>
      <Kicker>나는 어떤 러너였을까요?</Kicker>
      <Title data-step-heading="" tabIndex={-1}>
        2026 가이드런
        <br />
        돌아보기
      </Title>
      <Description>
        GrP에서 함께 달렸던 순간을 돌아보고
        <br />
        나만의 러너 카드를 만들어보세요!
      </Description>
      {/* 어두운 바탕이라 흰 선 모션(main_dark 의 선을 가늘게 다듬은 판)이 배경 없이 그대로 보인다 */}
      <Stage aria-hidden="true">
        <PixelArt animated thin name="runner" width={146} />
      </Stage>
    </StepContent>
    <StepFooter>
      <PrimaryButton onClick={onNext} type="button">
        시작하기
      </PrimaryButton>
    </StepFooter>
  </>
);

const Kicker = styled.p(({ theme }) => ({
  margin: 0,
  fontSize: theme.pxToRem(14),
  fontWeight: 700,
  lineHeight: 1.5,
  color: RECAP_COLOR.accent,
}));

const Title = styled.h1(({ theme }) => ({
  margin: 0,
  fontFamily: 'var(--recap-intro-font, PaperlogyIntro, sans-serif)',
  letterSpacing: '-0.02em',
  fontSize: theme.pxToRem(38),
  lineHeight: 1.3,
  wordBreak: 'keep-all',
  '&:focus': { outline: 'none' },
}));

const Description = styled.p(({ theme }) => ({
  margin: 0,
  fontSize: theme.pxToRem(16),
  lineHeight: 1.5,
  color: RECAP_COLOR.muted,
  wordBreak: 'keep-all',
}));

const Stage = styled.div(({ theme }) => ({
  display: 'grid',
  placeItems: 'center',
  width: '100%',
  marginTop: theme.spacing['2xl'],
  [SHORT_SCREEN]: { marginTop: theme.spacing.lg },
}));
