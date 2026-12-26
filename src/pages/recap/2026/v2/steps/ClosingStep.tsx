import type { ReactElement } from 'react';
import { useNavigate } from 'react-router-dom';

import { APP_PATH } from '@/router/path';

import { RunningPair } from '../components/RunningPair';
import { Eyebrow, Headline, Lead, PrimaryButton, SecondaryButton, StepContent, StepFooter } from '../components/ui';
import type { StepProps } from './types';

/** 비로그인 사용자를 위한 마무리 화면 */
export const ClosingStep = ({ onRestart }: StepProps): ReactElement => {
  const navigate = useNavigate();

  return (
    <>
      <StepContent style={{ justifyContent: 'safe center' }}>
        <Eyebrow>나의 2026년 만나기</Eyebrow>
        <RunningPair />
        <Headline data-step-heading="" tabIndex={-1}>
          로그인하면
          <br />
          나의 러너 카드를 받을 수 있어요
        </Headline>
        <Lead>함께 달린 날과 파트너, 나만의 러너 카드까지 로그인 후에 확인할 수 있어요.</Lead>
      </StepContent>
      <StepFooter>
        <PrimaryButton onClick={() => navigate(APP_PATH.LOGIN)} type="button">
          로그인하기
        </PrimaryButton>
        <SecondaryButton onClick={() => navigate(APP_PATH.SIGNUP)} type="button">
          회원가입하기
        </SecondaryButton>
        <SecondaryButton onClick={onRestart} type="button">
          처음부터 다시 보기
        </SecondaryButton>
      </StepFooter>
    </>
  );
};
