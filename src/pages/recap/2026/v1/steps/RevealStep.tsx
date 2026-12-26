import styled from '@emotion/styled';
import { useState, type ReactElement } from 'react';

import { HiddenText } from '@/components';
import { CardCanvas } from '../components/CardCanvas';
import { CardZoom } from '../components/CardZoom';
import { burst, floatY } from '../components/motion';
import {
  Headline,
  Lead,
  PrimaryButton,
  REDUCED_MOTION,
  StepContent,
  StepFooter,
} from '../components/ui';
import { flattenReason } from '../logic/resultText';
import { RECAP_COLOR, RECAP_GLOW } from '../palette';
import type { StepProps } from './types';

const PARTICLES = Array.from({ length: 16 }, (_, index) => {
  const angle = (index / 16) * Math.PI * 2;
  const distance = 110 + (index % 3) * 28;
  return {
    dx: `${Math.round(Math.cos(angle) * distance)}px`,
    dy: `${Math.round(Math.sin(angle) * distance)}px`,
    color: index % 2 === 0 ? '#FFFFFF' : RECAP_COLOR.primary,
  };
});

export const RevealStep = ({ user, cards, revealed, onReveal, onNext }: StepProps): ReactElement => {
  // 모아보기에서 돌아오면 이미 공개된 상태로 보여준다.
  const [flipped, setFlipped] = useState(revealed);
  const [burstNow] = useState(!revealed);
  if (!user || cards.length === 0) return <></>;
  const [primary] = cards;

  return (
    <>
      <StepContent>
        <Headline data-step-heading="" tabIndex={-1}>
          2026년 {user.name}님의
          <br />
          {user.attendance.length > 0 ? '러너 유형은...' : 'GrP 카드는...'}
        </Headline>

        <Scene>
          <Float $still={flipped}>
            <Flip $flipped={flipped}>
              <Face aria-hidden="true">
                <CardCanvas card={null} decorative scale={0.4} />
              </Face>
              <Face $front aria-hidden="true">
                <CardCanvas card={primary} decorative scale={0.4} />
              </Face>
            </Flip>
          </Float>
          {flipped && (
            <ZoomArea>
              <CardZoom card={primary} />
            </ZoomArea>
          )}
          {flipped &&
            burstNow &&
            PARTICLES.map((particle, index) => (
              <Particle
                aria-hidden="true"
                key={index}
                style={{ '--dx': particle.dx, '--dy': particle.dy, background: particle.color } as React.CSSProperties}
              />
            ))}
        </Scene>

        <Result aria-live="polite">
          {flipped ? (
            <HiddenText>
              카드가 공개됐어요. 대표 카드는 {flattenReason(primary.title)}. {primary.reason}
            </HiddenText>
          ) : (
            <Lead>카드를 뒤집어 확인해 보세요.</Lead>
          )}
        </Result>
      </StepContent>
      <StepFooter>
        {flipped ? (
          <PrimaryButton onClick={onNext} type="button">
            {user.attendance.length > 0 ? '내 카드 모두 보기' : '저장·공유하기'}
          </PrimaryButton>
        ) : (
          <PrimaryButton
            onClick={() => {
              setFlipped(true);
              onReveal();
            }}
            type="button"
          >
            카드 뒤집기
          </PrimaryButton>
        )}
      </StepFooter>
    </>
  );
};

/** 화면 높이가 허락하는 만큼 크게 */
const CARD_SIZE = 'min(78vw, 300px, max(180px, calc((100dvh - 390px) * 0.71)))';

const Scene = styled.div({
  position: 'relative',
  // 카드 아래 '크게 보기' 버튼 자리
  marginBottom: 48,
  display: 'grid',
  placeItems: 'center',
  width: '100%',
  perspective: 900,
});

// 뒤집힌 카드와 같은 크기의 자리. 3D 변형 바깥에 두어야 누를 수 있다.
const ZoomArea = styled.div({
  position: 'absolute',
  width: CARD_SIZE,
  aspectRatio: '810 / 1140',
});

// 3D 뒤집기와 부유 애니메이션이 같은 transform 을 쓰지 않도록 요소를 나눈다.
const Float = styled.div<{ $still: boolean }>(({ $still }) => ({
  animation: $still ? 'none' : `${floatY} 3s ease-in-out infinite`,
  [REDUCED_MOTION]: { animation: 'none' },
}));

const Flip = styled.div<{ $flipped: boolean }>(({ $flipped }) => ({
  position: 'relative',
  width: CARD_SIZE,
  aspectRatio: '810 / 1140',
  transformStyle: 'preserve-3d',
  transition: 'transform 800ms cubic-bezier(0.3, 0.7, 0.2, 1)',
  transform: $flipped ? 'rotateY(180deg)' : 'rotateY(0deg)',
  [REDUCED_MOTION]: { transition: 'none' },
}));

const Face = styled.div<{ $front?: boolean }>(({ $front }) => ({
  position: 'absolute',
  inset: 0,
  backfaceVisibility: 'hidden',
  transform: $front ? 'rotateY(180deg)' : 'none',
  border: 'none',
  borderRadius: '6.9% / 4.9%',
  overflow: 'hidden',
  boxShadow: RECAP_GLOW,
  '& canvas': { display: 'block' },
}));

const Particle = styled.span({
  position: 'absolute',
  top: '50%',
  left: '50%',
  width: 10,
  height: 10,
  animation: `${burst} 900ms steps(8) both`,
  [REDUCED_MOTION]: { display: 'none' },
});

const Result = styled.div(({ theme }) => ({
  display: 'grid',
  minHeight: theme.pxToRem(24),
  width: '100%',
}));
