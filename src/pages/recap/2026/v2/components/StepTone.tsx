import styled from '@emotion/styled';
import type { ReactElement } from 'react';

import { HIGH_CONTRAST_SELECTOR } from '@/styles/highContrastStyles';

import type { StepId } from '../types';

export type ToneKey = StepId | 'loading';

/**
 * 단계별 하늘색. 서비스 다크 배경(bg.brand-main)의 청록기를 아주 옅게 섞은 짙은 밤에서 시작해, 뒤로 갈수록 파란 새벽이 밝아지고
 * 마지막에는 지평선에 아주 옅은 살구빛이 돈다. 흰 글자가 읽히도록 빛은 아래쪽에만 모은다.
 * [꼭대기, 중간, 지평선 위, 지평선, 땅] 순서다.
 * 그라데이션은 transition 이 되지 않아 층을 겹쳐 두고 투명도로 넘긴다.
 */
const SKIES = {
  night: ['#0B1216', '#0D181E', '#0F2029', '#122730', '#0E1519'],
  stage1: ['#0A131A', '#0E1D28', '#112C3B', '#153747', '#11181E'],
  stage2: ['#0A141D', '#0F2231', '#143548', '#1C455A', '#131B22'],
  stage3: ['#0B1621', '#10273A', '#1A425B', '#385668', '#161D26'],
  stage4: ['#0D1723', '#14293F', '#284E6E', '#636378', '#1B1F2C'],
  stage5: ['#0E1A28', '#172F48', '#2F5D80', '#86727C', '#1F212E'],
  dawn: ['#102032', '#1A3955', '#3F7394', '#BE9184', '#27252F'],
} as const;

const STEP_SKY: Record<ToneKey, keyof typeof SKIES> = {
  loading: 'night',
  intro: 'night',
  analyzing: 'night',
  together: 'stage1',
  season: 'stage2',
  connections: 'stage3',
  tenure: 'stage4',
  community: 'stage2',
  mine: 'stage4',
  selecting: 'stage5',
  reveal: 'stage5',
  result: 'dawn',
  closing: 'dawn',
};

export const StepTone = ({ step }: { step: ToneKey }): ReactElement => (
  <Layers aria-hidden="true">
    {Object.entries(SKIES).map(([name, [top, middle, lift, horizon, ground]]) => (
      <Layer
        key={name}
        style={{
          opacity: STEP_SKY[step] === name ? 1 : 0,
          background: `linear-gradient(180deg, ${top} 0%, ${middle} 52%, ${lift} 78%, ${horizon} 90%, ${ground} 100%)`,
        }}
      />
    ))}
  </Layers>
);

const Layers = styled.div({
  position: 'absolute',
  inset: 0,
  pointerEvents: 'none',
  [HIGH_CONTRAST_SELECTOR]: { display: 'none' },
});

const Layer = styled.div({
  position: 'absolute',
  inset: 0,
  transition: 'opacity 1400ms ease',
  '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
});
