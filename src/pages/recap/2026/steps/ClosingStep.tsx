import type { ReactElement } from 'react';
import { useLocation, useNavigate, type NavigateOptions } from 'react-router-dom';

import { ANALYTICS_EVENT } from '@/api/core';
import { APP_PATH } from '@/router/path';

import type { RecapCta } from '../analytics';

import { RunningPair } from '../components/RunningPair';
import { Eyebrow, Headline, Lead, PrimaryButton, SecondaryButton, StepContent, StepFooter } from '../components/ui';
import type { StepProps } from './types';

/** 개인 기록이 없는 비로그인·승인 전 회원을 위한 마무리 화면 */
export const ClosingStep = ({ sessionKind, track }: StepProps): ReactElement => {
  const navigate = useNavigate();
  const location = useLocation();
  const restricted = sessionKind === 'restricted';
  const go = (cta: RecapCta, path: string, options?: NavigateOptions) => {
    track(ANALYTICS_EVENT.RECAP_CTA_CLICKED, { cta, step_id: 'closing' });
    navigate(path, options);
  };

  return (
    <>
      <StepContent style={{ justifyContent: 'safe center' }}>
        <Eyebrow>나의 2026년 만나기</Eyebrow>
        <RunningPair />
        <Headline data-step-heading="" tabIndex={-1}>
          {restricted ? '가입이 승인되면' : '로그인하면'}
          <br />
          나의 러너 카드를 받을 수 있어요
        </Headline>
        <Lead>
          {`함께 달린 날과 파트너, 나만의 러너 카드까지 ${restricted ? '가입 승인' : '로그인'} 후에 확인할 수 있어요.`}
        </Lead>
      </StepContent>
      <StepFooter>
        {restricted ? (
          <PrimaryButton onClick={() => go('home', APP_PATH.HOME)} type="button">
            홈으로 가기
          </PrimaryButton>
        ) : (
          <>
            <PrimaryButton onClick={() => go('login', APP_PATH.INTRO, { state: { from: location } })} type="button">
              로그인하기
            </PrimaryButton>
            <SecondaryButton onClick={() => go('signup', APP_PATH.SIGNUP)} type="button">
              회원가입하기
            </SecondaryButton>
          </>
        )}
      </StepFooter>
    </>
  );
};
