import { useEffect, useRef, type ReactElement } from 'react';

import { PixelArt } from '../components/PixelArt';
import { Headline, Lead, StepContent } from '../components/ui';

export const WAIT_STEP_MS = 2400;

const COPY = {
  analyzing: { title: '기록을 분석하고 있어요', body: '올해 함께 달린 순간을 모으는 중이에요.' },
  selecting: { title: '카드를 만들고 있어요', body: '올해의 기록으로 러너 카드를 만드는 중이에요.' },
};

type WaitStepProps = {
  variant: keyof typeof COPY;
  onDone: () => void;
  /** 설정 패널이 열려 있는 동안에는 넘어가지 않는다 */
  paused: boolean;
};

/** 레이턴시를 위한 중간 화면. 잠시 뒤 다음 화면으로 자동으로 넘어간다. */
export const WaitStep = ({ variant, onDone, paused }: WaitStepProps): ReactElement => {
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  });
  useEffect(() => {
    if (paused) return;
    const timer = setTimeout(() => done.current(), WAIT_STEP_MS);
    return () => clearTimeout(timer);
  }, [paused, variant]);

  return (
    <StepContent style={{ justifyContent: 'safe center' }}>
      <PixelArt animated name="runner" />
      <Headline data-step-heading="" tabIndex={-1}>
        {COPY[variant].title}
      </Headline>
      <Lead>{COPY[variant].body}</Lead>
    </StepContent>
  );
};
